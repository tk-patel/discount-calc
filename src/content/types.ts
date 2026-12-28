export interface Words {
  title: string;
  heading?: string;
  description: string;
}

export interface Receipt {
  caption: string;
  lines: [label: string, amount: string][];
  total: string;
  saving?: string;
}

export interface Common {
  back: string;
  morePages: string;
  help: string;
  'stacked-discounts': string;
  'sales-tax': string;
  bogo: string;
  privacy: string;
  inEnglish: string;
  feedback: string;
  youPay: string;
  openInCalculator: string;
}
