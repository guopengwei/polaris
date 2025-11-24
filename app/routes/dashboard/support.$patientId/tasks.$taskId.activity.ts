import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";

import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";
import {
  formatActivityMessage,
  getTaskActivities,
  type TaskActivity,
} from "~/lib/services/task-activity.server";

export type TaskActivityLoaderData = {
  activities: Array<
    TaskActivity & {
      formattedMessage: string;
    }
  >;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { patientId, taskId } = params;
  if (!patientId || !taskId) {
    throw new Response("Invalid task reference", { status: 400 });
  }

  await requireSupportWorkspaceUser(request, patientId);

  const activities = await getTaskActivities(taskId, { limit: 50 });

  return data<TaskActivityLoaderData>({
    activities: activities.map((activity) => ({
      ...activity,
      formattedMessage: formatActivityMessage(activity),
    })),
  });
}
