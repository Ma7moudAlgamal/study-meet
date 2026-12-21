"use server";

import {createClient} from "@/lib/supabase/server"
import { redirect } from "next/navigation";

export async function signOut() {
   const supabase = await createClient(); 
   const {error} = await supabase.auth.signOut({scope: "local"});
   if (error) {
       throw new Error(error.message);
   }
   redirect("/sign-in");
}