import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CompanyPageRow } from "~/types/companyPage";
import { PriceFlowChart } from "./PriceFlowChart";

const rows: CompanyPageRow[] = Array.from({ length: 30 }, (_, i) => {
  const missing = i === 12;
  const close = 195000 + Math.round(Math.sin(i / 3) * 6000) + i * 200;
  return {
    date: `202611${String(i + 1).padStart(2, "0")}`,
    amount: missing ? null : Math.round(Math.sin(i / 2) * 9000),
    quantity: missing ? null : 1000 * i,
    adjusted_close: missing ? null : close,
    close: missing ? null : close,
    change_pct: missing ? null : 0.5,
    turnover_krw: null,
    turnover_pct: missing ? null : 1.1,
  };
});

const meta: Meta<typeof PriceFlowChart> = {
  title: "Dashboard/Company/PriceFlowChart",
  component: PriceFlowChart,
  parameters: { layout: "padded" },
  args: { rows },
};

export default meta;
type Story = StoryObj<typeof PriceFlowChart>;

export const Default: Story = {};

export const Empty: Story = { args: { rows: [] } };
