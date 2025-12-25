const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const isValidIP = (ip) => {
  const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
  return ipRegex.test(ip);
};

const isValidDate = (date) => {
  return new Date(date) instanceof Date && !isNaN(new Date(date));
};

module.exports = { isValidEmail, isValidIP, isValidDate };
