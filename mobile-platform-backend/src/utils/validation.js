const formatValidationError = (error) => {
  if (!error?.details) {
    return undefined;
  }

  return error.details.reduce((accumulator, detail) => {
    const key = detail.path.join('.') || 'form';
    accumulator[key] = detail.message;
    return accumulator;
  }, {});
};

module.exports = {
  formatValidationError
};
