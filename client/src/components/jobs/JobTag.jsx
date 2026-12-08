// JobTag: a job number drawn as a small yellow repair tag ("FF-1042").
// The same shape as the paper tag a shop ties to a device, so a job number
// is recognisable anywhere in the app. The shape is the `job-tag` class in index.css.

const SIZES = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-3xl',
};

export function JobTag({ number, size = 'sm', className = '' }) {
  return <span className={`job-tag ${SIZES[size]} ${className}`}>{number}</span>;
}
