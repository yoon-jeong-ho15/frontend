import type { Meta, StoryObj } from "@storybook/react-vite";
import { CompanyDashboardHeader } from "./CompanyDashboardHeader";

const mockCompanies = [
  { id: "005930", name: "삼성전자" },
  { id: "000660", name: "SK하이닉스" },
  { id: "035420", name: "NAVER" },
  { id: "035720", name: "카카오" },
  { id: "005380", name: "현대차" },
];

const meta: Meta<typeof CompanyDashboardHeader> = {
  title: "Dashboard/Company/CompanyDashboardHeader",
  component: CompanyDashboardHeader,
  parameters: {
    layout: "padded",
  },
  args: {
    company: {
      id: "005930",
      name: "삼성전자",
      sector_name: "전기·전자",
      market: "KOSPI200",
      market_cap_krw: 1167501800000000,
      classification_as_of: null,
    },
    sortedCompanies: mockCompanies,
    onCompanyChange: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof CompanyDashboardHeader>;

export const Default: Story = {};

export const NoMarketCap: Story = {
  args: {
    company: {
      id: "005930",
      name: "삼성전자",
      sector_name: null,
      market: "KOSPI200",
      market_cap_krw: null,
      classification_as_of: null,
    },
  },
};

export const EmptyCompanyList: Story = {
  args: { sortedCompanies: [] },
};

export const LongCompanyName: Story = {
  args: {
    company: {
      id: "042670",
      name: "에이치디현대인프라코어주식회사",
      sector_name: "기계·장비",
      market: "KOSPI200",
      market_cap_krw: 3200000000000,
      classification_as_of: null,
    },
  },
};
