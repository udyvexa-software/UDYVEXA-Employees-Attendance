// Frontend/src/utils/numberToWords.js

const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const teens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

const convertLessThanOneThousand = (num) => {
  if (num === 0) {
    return '';
  }

  let result = '';
  if (num >= 100) {
    result += ones[Math.floor(num / 100)] + ' hundred ';
    num %= 100;
  }

  if (num >= 10 && num <= 19) {
    result += teens[num - 10];
  } else {
    if (num >= 20) {
      result += tens[Math.floor(num / 10)];
      num %= 10;
    }
    if (num > 0) {
      result += (result ? ' ' : '') + ones[num];
    }
  }

  return result;
};

export const numberToWords = (num) => {
  if (num === 0) {
    return 'zero';
  }

  let words = '';
  if (num >= 10000000) {
    words += convertLessThanOneThousand(Math.floor(num / 10000000)) + ' crore ';
    num %= 10000000;
  }
  if (num >= 100000) {
    words += convertLessThanOneThousand(Math.floor(num / 100000)) + ' lakh ';
    num %= 100000;
  }
  if (num >= 1000) {
    words += convertLessThanOneThousand(Math.floor(num / 1000)) + ' thousand ';
    num %= 1000;
  }
  words += convertLessThanOneThousand(num);

  return words.trim().replace(/\s+/g, ' ');
};
