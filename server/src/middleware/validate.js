import { ApiError } from '../utils/ApiError.js';

export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.flatten().fieldErrors;
    return next(new ApiError(400, 'Validation failed', details));
  }
  req[source] = result.data;
  next();
};
