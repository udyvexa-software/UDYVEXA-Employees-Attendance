const getISTComponents = (date) => {
  const year = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
  }).format(date);
  const month = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    month: "2-digit",
  }).format(date);
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
  }).format(date);
  const hours = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    hour12: false,
  }).format(date);
  const minutes = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    minute: "2-digit",
  }).format(date);

  const finalHours = hours === "24" ? 0 : parseInt(hours, 10);

  return {
    year: parseInt(year, 10),
    month: parseInt(month, 10),
    day: parseInt(day, 10),
    hours: finalHours,
    minutes: parseInt(minutes, 10),
  };
};

export const isTimeBefore = (date, targetHours, targetMinutes) => {
  const { hours, minutes } = getISTComponents(date);
  return (
    hours < targetHours || (hours === targetHours && minutes < targetMinutes)
  );
};
