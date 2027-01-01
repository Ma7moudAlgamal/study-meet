"use server";
import { createClient} from "@/lib/supabase/server"
import { mapCancelSessionError, mapJoinSessionError } from "@/lib/db-errors"
import type { SessionActionResult } from "@/types";
import { refresh } from "next/cache";

export async function joinSession(sessionId: string): Promise<SessionActionResult> {
    const supabase = await createClient();

    const { error } = await supabase.rpc("join_session", {p_session_id: sessionId});

    if (error) {
        console.error("Failed to join session", error);
        if (error.code === "P0001") {
            refresh();
        }
        return {ok: false, message: mapJoinSessionError(error)};
    }
    refresh();
    return {ok: true};
}

export async function leaveSession(sessionId: string): Promise<SessionActionResult> {

    const supabase = await createClient();

    const {data: { user }, error} = await supabase.auth.getUser();

    if (error || !user) {
        console.error("Failed to get user for leaving session", error);
        return {ok: false, message: "You have been signed out. Please sign in again to leave the session."};
    }

    // Both filters matter. RLS also lets a host remove other members, so without
    // user_id a host leaving would remove everyone and delete the session.
    // No row to delete means they had already left, which is fine.
    const { error: leaveError } = await supabase.from("session_members").delete().eq("session_id", sessionId).eq("user_id", user.id);

    if (leaveError) {
        console.error("Failed to leave session", leaveError);
        return {ok: false, message: "We couldn't remove you from this session. Please try again."};
    }

    refresh();
    return {ok: true};
}

export async function cancelSession(sessionId: string): Promise<SessionActionResult> {
    const supabase = await createClient();

    const {data: { user }, error} = await supabase.auth.getUser();

    if (error || !user) {
        console.error("Failed to get user for cancelling session", error);
        return {ok: false, message: "You have been signed out. Please sign in again to cancel the session."};
    }

    // The database doesn't stop a host from cancelling a session that already
    // ended, so filter those out here. ends_at too: status can be up to 15
    // minutes late.
    const { data: cancelled, error: cancelError } = await supabase
        .from("study_sessions")
        .update({status: "cancelled"})
        .eq("id", sessionId)
        .eq("host_id", user.id)
        .in("status", ["upcoming", "full", "ongoing"])
        .gt("ends_at", new Date().toISOString())
        .select("id");

    // No refresh() on failure: it could remove the dialog before the student has
    // read the message. ConfirmActionButton refreshes when they close it.
    if (cancelError) {
        console.error("Failed to cancel session", cancelError);
        return {ok: false, message: mapCancelSessionError(cancelError)};
    }

    // An update that matches no rows isn't an error, so check for it.
    if (cancelled.length === 0) {
        return {ok: false, message: "This session can't be cancelled anymore. It may have ended, or you may no longer be the host."};
    }

    refresh();
    return {ok: true};
}
