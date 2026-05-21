import { supabase } from "./supabase";

const COUPLE_CODE = "lucas-debora-001";

export async function loadRemoteAppData(defaultData) {
  if (!supabase) return defaultData;

  const { data, error } = await supabase
    .from("app_states")
    .select("state")
    .eq("couple_code", COUPLE_CODE)
    .single();

  if (error || !data?.state) {
    return defaultData;
  }

  return data.state;
}

export async function saveRemoteAppData(state) {
  if (!supabase) return;

  const { error } = await supabase
    .from("app_states")
    .upsert(
      {
        couple_code: COUPLE_CODE,
        app_name: state.appName || "Finance App",
        state,
      },
      { onConflict: "couple_code" }
    );

  if (error) {
    throw error;
  }
}