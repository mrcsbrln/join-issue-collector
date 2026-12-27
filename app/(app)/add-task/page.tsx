import { createClient } from "@/lib/supabase/server";
import AddTaskForm from "@/components/tasks/AddTaskForm";

async function getContacts() {
  const supabase = await createClient();
  const { data } = await supabase.from("contacts").select("*").order("name");
  return data ?? [];
}

export default async function AddTaskPage() {
  const contacts = await getContacts();

  return (
    <div>
      <h1 className="text-page font-bold text-black mb-section">Add Task</h1>
      <AddTaskForm contacts={contacts} />
    </div>
  );
}
