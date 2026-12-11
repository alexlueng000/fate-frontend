import FiveElementDistribution from './FiveElementDistribution';
import { buildElementDistribution } from '@/app/lib/bazi/elementDistribution';

/** Replace this sample with the API response's mingpan object. */
export default function FiveElementDistributionExample() {
  const data = buildElementDistribution({
    four_pillars: {
      year: ['庚', '丑'], month: ['丙', '寅'], day: ['甲', '子'], hour: ['丁', '卯'],
    },
  });
  return <FiveElementDistribution data={data} />;
}
