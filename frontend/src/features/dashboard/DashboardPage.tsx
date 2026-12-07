import { Link } from "react-router";
import { LoadError, Loading } from "../../components/ui/Loading";
import { Panel, PanelHeader } from "../../components/ui/Panel";
import { StageShareBar } from "../deals/StageShareBar";
import { FollowUps } from "./FollowUps";
import { Funnel } from "./Funnel";
import { useDashboard } from "./hooks";
import { IndustryPie } from "./IndustryPie";
import { RecentActivity } from "./RecentActivity";
import { RevenueLine } from "./RevenueLine";
import { SummaryBand } from "./SummaryBand";
import { WonLostBars } from "./WonLostBars";

/** The landing page. Every figure comes from /api/dashboard (R6.8). */
export function DashboardPage() {
  const dash = useDashboard();
  if (dash.isPending) return <Loading label="Loading the dashboard" />;
  if (dash.isError) return <LoadError error={dash.error} />;
  const d = dash.data;

  return (
    <>
      <SummaryBand data={d} />
      <Panel>
        <PanelHeader
          title="Pipeline by stage"
          action={
            <Link to="/pipeline" className="text-xs font-semibold text-sea-green-ink hover:underline">
              Open the board
            </Link>
          }
        />
        <StageShareBar stages={d.stages} />
      </Panel>
      <div className="grid grid-cols-[3fr_2fr] gap-5">
        <RevenueLine months={d.months} />
        <IndustryPie pie={d.industries} />
      </div>
      <div className="grid grid-cols-2 gap-5">
        <WonLostBars months={d.months} />
        <Funnel steps={d.funnel} />
      </div>
      <div className="grid grid-cols-2 items-start gap-5">
        <FollowUps items={d.follow_ups} overdue={d.tiles.overdue_count} />
        <RecentActivity items={d.recent} />
      </div>
    </>
  );
}
