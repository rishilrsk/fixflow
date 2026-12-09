// live.js: LIVE UPDATES with Socket.io (Phase 7, D-177).
//
// Without this, a screen only shows a change after a refresh. With it, the
// server PUSHES a short message ("job X changed") to every open screen that
// should know, and those screens reload the data through the normal API.
//
// Who hears what is decided by ROOMS (a named group of connections):
//   shop:<shopId>  every logged-in screen of that shop (never another shop's, T-18)
//   user:<userId>  one person's screens, so we can cut them off (logout, deactivation)
//   job:<jobId>    a customer's tracking page for that one repair
//
// The messages carry NO data, only "what changed" (an id). The screen then asks
// the API, which checks the login and the shop as usual. So even a bug in the
// rooms could at worst make a screen reload, never show someone else's data.

import { Server } from 'socket.io';

import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { verifyLiveTicket } from '../utils/token.js';

let io = null; // null until startLive() runs (e.g. most tests): every notify is then a no-op

export function startLive(httpServer) {
  io = new Server(httpServer, {
    path: '/socket.io',
    transports: ['websocket'], // no long-polling fallback: fewer moving parts
    serveClient: false, // the React app bundles its own client
    maxHttpBufferSize: 1024, // clients never send us data; refuse big messages
    // In production the browser connects from the Vercel site straight to Render.
    // Only accept connections started by OUR web app (other sites' pages can't
    // open a live connection on a visitor's behalf). Tickets are still required.
    allowRequest: (req, callback) =>
      callback(null, !config.isProduction || req.headers.origin === config.clientOrigin),
  });

  // Runs once per new connection, BEFORE it's accepted: check the ticket.
  io.use(async (socket, next) => {
    try {
      const ticket = verifyLiveTicket(socket.handshake.auth?.ticket);
      if (ticket.kind === 'staff') {
        // Loaded fresh, like requireAuth: a deactivated user can't connect.
        const user = await User.findById(ticket.sub).select('shopId isActive mustChangePassword');
        if (!user || !user.isActive || user.mustChangePassword) throw new Error('not allowed');
        socket.data.rooms = [`shop:${user.shopId}`, `user:${user.id}`];
      } else if (ticket.kind === 'customer') {
        socket.data.rooms = [`job:${ticket.sub}`];
      } else {
        throw new Error('unknown ticket');
      }
      next();
    } catch {
      next(new Error('Not allowed')); // same answer for every failure
    }
  });

  io.on('connection', (socket) => {
    socket.join(socket.data.rooms);
  });

  return io;
}

// ── What the controllers call after a successful change ──────────────

// A job changed (status, assignee, parts, payments, quote answer...).
export function jobChanged(job) {
  if (!io) return;
  const jobId = String(job._id);
  // shopId may be populated (an object) or a plain id, depending on the query.
  const shopId = String(job.shopId?._id ?? job.shopId);
  io.to(`shop:${shopId}`).emit('job:changed', { jobId });
  io.to(`job:${jobId}`).emit('job:changed', { jobId });
}

// The parts shelf changed (new part, edit, restock, or stock used by a job).
export function partsChanged(shopId) {
  if (!io) return;
  io.to(`shop:${shopId}`).emit('parts:changed', {});
}

// Cut off every live connection of one person: after "Log out of all devices",
// a password change or reset, or deactivation (D-176). Their screens reconnect
// only if they can still get a ticket, i.e. if they're still allowed in.
export function disconnectUser(userId) {
  if (!io) return;
  io.in(`user:${userId}`).disconnectSockets(true);
}
