// part.service.js: the shop's spare-parts inventory. Scoped by shopId (D-021).

import { Part, CASE_INSENSITIVE } from '../models/Part.js';
import { AppError } from '../utils/AppError.js';

export function listParts(shopId) {
  // A–Z, ignoring capitals ("battery" next to "Battery").
  return Part.find({ shopId }).sort({ name: 1 }).collation(CASE_INSENSITIVE);
}

export async function createPart(shopId, fields) {
  try {
    return await Part.create({ ...fields, shopId });
  } catch (error) {
    if (error.code === 11000) throw new AppError('You already have a part with this name', 409);
    throw error;
  }
}

export async function updatePart(shopId, partId, fields) {
  try {
    const part = await Part.findOneAndUpdate({ _id: partId, shopId }, { $set: fields }, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!part) throw new AppError('Part not found', 404);
    return part;
  } catch (error) {
    if (error.code === 11000) throw new AppError('You already have a part with this name', 409);
    throw error;
  }
}

// $inc, never "set stock = N": a restock and a job using the part at the same
// moment must both count (D-143).
export async function restockPart(shopId, partId, quantity) {
  const part = await Part.findOneAndUpdate(
    { _id: partId, shopId },
    { $inc: { stock: quantity } },
    { returnDocument: 'after' }
  );
  if (!part) throw new AppError('Part not found', 404);
  return part;
}
