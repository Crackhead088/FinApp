/**
 * Currency conversion utilities
 * Handles HKD <-> USD conversions with live exchange rates
 */

// Fixed exchange rate for now (will be updated with API later)
// 1 USD = 7.8 HKD (Hong Kong Dollar is pegged to USD)
const USD_TO_HKD_RATE = 7.8;

/**
 * Converts USD to HKD
 */
export const usdToHkd = (usd: number): number => {
  return usd * USD_TO_HKD_RATE;
};

/**
 * Converts HKD to USD
 */
export const hkdToUsd = (hkd: number): number => {
  return hkd / USD_TO_HKD_RATE;
};

/**
 * Converts an amount from one currency to another
 */
export const convertCurrency = (
  amount: number,
  fromCurrency: 'USD' | 'HKD',
  toCurrency: 'USD' | 'HKD'
): number => {
  if (fromCurrency === toCurrency) {
    return amount;
  }
  
  if (fromCurrency === 'USD' && toCurrency === 'HKD') {
    return usdToHkd(amount);
  }
  
  if (fromCurrency === 'HKD' && toCurrency === 'USD') {
    return hkdToUsd(amount);
  }
  
  return amount;
};

/**
 * Formats currency value with appropriate symbol
 * Shows 1 decimal place unless the value is an integer
 */
export const formatCurrency = (amount: number, currency: 'USD' | 'HKD'): string => {
  const symbol = currency === 'USD' ? '$' : 'HK$';
  
  // Check if it's an integer
  if (Number.isInteger(amount)) {
    return `${symbol}${amount.toLocaleString('en-US')}`;
  }
  
  // Show 1 decimal place for non-integers
  return `${symbol}${amount.toLocaleString('en-US', { 
    minimumFractionDigits: 1, 
    maximumFractionDigits: 1 
  })}`;
};

/**
 * Gets the current exchange rate
 */
export const getExchangeRate = (): number => {
  return USD_TO_HKD_RATE;
};

