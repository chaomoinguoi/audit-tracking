const getDateRange = (days = 1) => {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);
  
  return {
    start: startDate.toISOString(),
    end: endDate.toISOString(),
  };
};

const formatDate = (date) => {
  return new Date(date).toLocaleString('vi-VN');
};

const getDayOfWeek = (date) => {
  const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  return days[new Date(date).getDay()];
};

module.exports = { getDateRange, formatDate, getDayOfWeek };
