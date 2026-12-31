"use server";
import { createClient} from "@/lib/supabase/server"
import { mapJoinSessionError } from "@/lib/db-errors"
import { refresh } from "next/cache";

type JoinSessionResult = {ok: true} | {ok: false; message: string};

export async function joinSession(sessionId: string): Promise<JoinSessionResult> {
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