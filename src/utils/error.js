export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;

  const responseData = error.response?.data;
  if (responseData?.message) {
    return responseData.message;
  }

  if (Array.isArray(responseData?.errors) && responseData.errors[0]?.message) {
    return responseData.errors[0].message;
  }

  if (error.message === 'Network Error') {
    return 'Unable to connect to the server. Please check your connection.';
  }

  return error.message || fallback;
}
