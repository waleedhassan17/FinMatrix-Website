import { COMPANY_ADDRESS } from '@/features/landing/constants';

/**
 * The company's postal address, wherever the company is shown. Renders nothing
 * while COMPANY_ADDRESS is empty — set it once in constants.ts to publish it on
 * every page that renders this.
 */
export function CompanyAddress({ className }: { className?: string }) {
  if (!COMPANY_ADDRESS.trim()) return null;
  return <address className={className}>{COMPANY_ADDRESS}</address>;
}

export default CompanyAddress;
