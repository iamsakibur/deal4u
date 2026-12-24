export function money(minor:number,currency="BDT"){return new Intl.NumberFormat("en-BD",{style:"currency",currency,maximumFractionDigits:2}).format(minor/100)}
