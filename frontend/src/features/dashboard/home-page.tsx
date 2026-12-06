import { Activity, ArrowRight, Mail, Plus, Scale, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthPrompt } from "@/features/auth/auth-prompt-context";
import { formatMoneyDisplay } from "@/features/expenses/money";
import { useAuth } from "@/hooks/use-auth";
import { BalanceSummary } from "./balance-overview";
import { DashboardPage } from "./dashboard-page";

// Deliberately local examples: no real group IDs, memberships, or private API calls.
const EXAMPLE_GROUPS = [
  { name: "Weekend trip", members: 4, balance: 185000n },
  { name: "Roommates", members: 3, balance: -65000n },
  { name: "Friday dinner", members: 5, balance: 80000n },
];

const EXAMPLE_ACTIVITY = [
  { title: "Alex added Stay for the weekend", detail: "Weekend trip · Split equally between 4 people", amount: 740000n },
  { title: "Sam added Groceries", detail: "Roommates · Split equally between 3 people", amount: 195000n },
  { title: "You added Dinner", detail: "Friday dinner · Split equally between 5 people", amount: 400000n },
];

export function HomePage() {
  const { user } = useAuth();
  return user ? <DashboardPage /> : <GuestDashboard />;
}

function GuestDashboard() {
  const requestAuth = useAuthPrompt();
  const openGroups = () => requestAuth({ reason: "view your groups", returnTo: "/groups" });

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border-subtle bg-surface px-4 py-3 text-sm">
        <Badge variant="accent">Example dashboard</Badge>
        <p className="text-ink-secondary">Take a look around. These groups and balances are examples.</p>
      </div>
      <PageHeader
        title="Shared expenses, all in one place"
        description="Keep track of group spending, see who owes what, and settle up. Sign in to start your own circle."
        actions={
          <Button onClick={() => requestAuth({ reason: "add an expense", returnTo: "/groups" })}>
            <Plus className="size-4" aria-hidden="true" /> Add expense
          </Button>
        }
      />
      <section aria-label="Example balances" className="grid gap-4 md:grid-cols-2">
        <BalanceSummary currency="INR" owed={265000n} owes={65000n} openGroups={3} />
        <Card>
          <CardHeader>
            <CardTitle>Make room for your next plan</CardTitle>
            <CardDescription>A trip, a shared home, or dinner with friends. Keep each group’s expenses and balances together.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => requestAuth({ reason: "create a group", returnTo: "/groups" })}>
              <Users className="size-4" aria-hidden="true" /> New group
            </Button>
            <Button variant="ghost" onClick={() => requestAuth({ reason: "record a settlement", returnTo: "/groups" })}>
              <Scale className="size-4" aria-hidden="true" /> Settle up
            </Button>
          </CardContent>
        </Card>
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-label="Example groups" className="min-w-0">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle>Your groups</CardTitle>
              <Button variant="ghost" size="sm" onClick={openGroups}>View all <ArrowRight className="size-3.5" aria-hidden="true" /></Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {EXAMPLE_GROUPS.map((group) => (
                <div key={group.name} className="rounded-lg border border-border-subtle p-4">
                  <button type="button" onClick={openGroups} className="flex w-full items-start justify-between gap-3 rounded-sm text-left cursor-pointer">
                    <span className="min-w-0">
                      <span className="block font-semibold text-ink">{group.name}</span>
                      <span className="mt-1 block text-xs text-ink-secondary">{group.members} members · INR</span>
                    </span>
                    <span className="shrink-0 text-right text-xs text-ink-secondary">
                      {group.balance > 0n ? "You’re owed" : "You owe"}
                      <span className="mt-1 block text-sm font-semibold tabular-nums text-ink">
                        {formatMoneyDisplay(group.balance < 0n ? -group.balance : group.balance, "INR")}
                      </span>
                    </span>
                  </button>
                  <div className="mt-3 flex gap-4 border-t border-border-subtle pt-3">
                    <button type="button" onClick={() => requestAuth({ reason: "view group balances", returnTo: "/groups" })} className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline cursor-pointer">
                      <Scale className="size-3.5" aria-hidden="true" /> Balances
                    </button>
                    <button type="button" onClick={() => requestAuth({ reason: "view your activity", returnTo: "/activity" })} className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline cursor-pointer">
                      <Activity className="size-3.5" aria-hidden="true" /> Activity
                    </button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Active groups</CardTitle></CardHeader>
            <CardContent><p className="font-display text-3xl font-extrabold tabular-nums">3</p><p className="mt-1 text-sm text-ink-secondary">In this example dashboard.</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Invited to a group?</CardTitle><CardDescription>Your invitations will appear here once you sign in.</CardDescription></CardHeader>
            <CardContent><Button variant="outline" onClick={() => requestAuth({ reason: "view your invitations", returnTo: "/invitations" })}><Mail className="size-4" aria-hidden="true" /> View invitations</Button></CardContent>
          </Card>
        </div>
      </div>

      <section aria-label="Example recent activity">
        <Card>
          <CardHeader><CardTitle>Recent activity</CardTitle><CardDescription>A glimpse of how shared spending stays in sync.</CardDescription></CardHeader>
          <CardContent className="divide-y divide-border-subtle">
            {EXAMPLE_ACTIVITY.map((item) => (
              <div key={item.title} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0 text-sm">
                <div><p className="font-medium text-ink">{item.title}</p><p className="mt-1 text-xs text-ink-secondary">{item.detail}</p></div>
                <span className="font-semibold tabular-nums">{formatMoneyDisplay(item.amount, "INR")}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
