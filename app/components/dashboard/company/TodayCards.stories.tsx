import type { Meta, StoryObj } from "@storybook/react-vite";
import { TodayCards } from "./TodayCards";

const meta: Meta<typeof TodayCards> = {
  title: "Dashboard/Company/TodayCards",
  component: TodayCards,
  parameters: { layout: "padded" },
  args: {
    today: {
      date: "20261203",
      amount: 36623,
      turnover_pct: 1.2,
      streak_days: 3,
      streak_amount: 90000,
      larger_than_pct: 88,
      prior_avg_abs: 20000,
      history_days: 60,
    },
  },
};

export default meta;
type Story = StoryObj<typeof TodayCards>;

export const Default: Story = {};

export const NotCollected: Story = {
  args: {
    today: {
      date: "20261203",
      amount: null,
      turnover_pct: null,
      streak_days: 0,
      streak_amount: 0,
      larger_than_pct: null,
      prior_avg_abs: null,
      history_days: 60,
    },
  },
};

export const ShortHistory: Story = {
  args: {
    today: {
      date: "20261203",
      amount: -5000,
      turnover_pct: null,
      streak_days: -2,
      streak_amount: -8000,
      larger_than_pct: null,
      prior_avg_abs: null,
      history_days: 30,
    },
  },
};
