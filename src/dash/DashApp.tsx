import { Navigate, Route, Routes } from "react-router-dom";
import { GuildFrame, PickerFrame } from "@/dash/DashShell";
import { DashProvider, GuildGate, useDash } from "@/dash/store";
import SignIn from "@/dash/pages/SignIn";
import Cases from "@/dash/pages/Cases";
import Leaderboard from "@/dash/pages/Leaderboard";
import Overview from "@/dash/pages/Overview";
import Picker from "@/dash/pages/Picker";
import Plan from "@/dash/pages/Plan";
import Settings from "@/dash/pages/Settings";
import Toy from "@/dash/pages/Toy";
import Toys from "@/dash/pages/Toys";

/** the whole dashboard. It is one lazy chunk, so people who never open it never download it. */
export default function DashApp() {
  return (
    <DashProvider>
      <Gate />
    </DashProvider>
  );
}

function Gate() {
  const { status } = useDash();
  if (status !== "ready") {
    return (
      <Routes>
        <Route element={<PickerFrame />}>
          <Route path="*" element={<SignIn />} />
        </Route>
      </Routes>
    );
  }
  return (
      <Routes>
        <Route element={<PickerFrame />}>
          <Route index element={<Picker />} />
        </Route>
        <Route
          path=":gid"
          element={
            <GuildGate>
              <GuildFrame />
            </GuildGate>
          }
        >
          <Route index element={<Overview />} />
          <Route path="toys" element={<Toys />} />
          <Route path="toys/:mod" element={<Toy />} />
          <Route path="cases" element={<Cases />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="plan" element={<Plan />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="." replace />} />
        </Route>
      </Routes>
  );
}
