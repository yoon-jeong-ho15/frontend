import type { Meta, StoryObj } from "@storybook/react-vite";
import { CompanyHistoryTable } from "./CompanyHistoryTable";
import { MemoryRouter } from "react-router";
import type { CompanyPageRow } from "~/types/companyPage";

const mockRows = [
  [20, 6650, 95000, 1.4, 70000, 1.2],
  [19, -2800, -40000, 0.6, 69500, -0.7],
  [18, null, null, null, null, null],
  [17, 8400, 120000, 1.9, 70200, 0.4],
  [16, 4200, 60000, 0.9, 69900, 0.3],
  [15, -700, -10000, 0.2, 69700, -0.3],
  [14, 3150, 45000, 0.7, 69900, 0.1],
].reverse().map(([day, amount, quantity, turnover_pct, close, change_pct]) => ({
  date: `202606${day}`,
  amount,
  quantity,
  adjusted_close: close,
  close,
  change_pct,
  turnover_krw: null,
  turnover_pct,
})) as CompanyPageRow[];

const meta: Meta<typeof CompanyHistoryTable> = {
  title: "Dashboard/Company/CompanyHistoryTable",
  component: CompanyHistoryTable,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  parameters: {
    layout: "padded",
  },
};

export default meta;
type Story = StoryObj<typeof CompanyHistoryTable>;

export const Default: Story = {
  args: {
    rows: mockRows,
    companyId: "005930",
  },
};

export const Empty: Story = {
  args: {
    rows: [],
    companyId: "005930",
  },
};
