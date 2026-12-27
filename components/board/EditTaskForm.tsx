"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import {
  Contact,
  Priority,
  Category,
  TaskWithRelations,
  Subtask,
} from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import PrioritySelector from "@/components/tasks/PrioritySelector";
import AssignedToDropdown from "@/components/tasks/AssignedToDropdown";
import SubtaskInput from "@/components/tasks/SubtaskInput";
import CategoryDropdown from "@/components/tasks/CategoryDropdown";
import Button from "@/components/ui/Button";
import {
  CancelIcon,
  CheckIcon,
  FormGroup,
  Required,
  TaskFormLayout,
  TaskFormValues,
  TaskTextFields,
} from "@/components/tasks/TaskFormFields";

function ExistingSubtasks({
  subtasks,
  onRemove,
}: {
  subtasks: Subtask[];
  onRemove: (id: string) => void;
}) {
  if (subtasks.length === 0) return null;
  return (
    <ul className="flex flex-col">
      {subtasks.map((s) => (
        <li
          key={s.id}
          className="flex items-center justify-between gap-2 min-h-11 pl-4 rounded-control hover:bg-bg-app transition-colors duration-100"
        >
          <span className="text-base text-navy flex-1 min-w-0 py-2 wrap-break-word">
            · {s.title}
          </span>
          <button
            type="button"
            onClick={() => onRemove(s.id)}
            aria-label={`Remove subtask ${s.title}`}
            className="flex items-center justify-center size-11 shrink-0 cursor-pointer text-navy hover:text-blue transition-colors duration-100"
          >
            <CancelIcon />
          </button>
        </li>
      ))}
    </ul>
  );
}

interface EditTaskFormProps {
  task: TaskWithRelations;
  contacts: Contact[];
  onCancel: () => void;
  onSuccess: (updated: TaskWithRelations) => void;
}

export default function EditTaskForm({
  task,
  contacts,
  onCancel,
  onSuccess,
}: EditTaskFormProps) {
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [assignedIds, setAssignedIds] = useState<string[]>(
    task.contacts.map((c) => c.id),
  );
  const [category, setCategory] = useState<Category | null>(task.category);
  const [categoryError, setCategoryError] = useState("");
  const [loading, setLoading] = useState(false);
  const [existingSubtasks, setExistingSubtasks] = useState<Subtask[]>(
    task.subtasks,
  );
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [newSubtasks, setNewSubtasks] = useState<string[]>([]);

  const form = useForm<TaskFormValues>({
    defaultValues: {
      title: task.title,
      description: task.description ?? "",
      dueDate: task.due_date,
    },
  });

  function removeExisting(id: string) {
    setExistingSubtasks((prev) => prev.filter((s) => s.id !== id));
    setRemovedIds((prev) => [...prev, id]);
  }

  async function onSubmit(values: TaskFormValues) {
    if (!category) {
      setCategoryError("This field is required");
      return;
    }
    setCategoryError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: taskErr } = await supabase
        .from("tasks")
        .update({
          title: values.title.trim(),
          description: values.description.trim() || null,
          category,
          priority,
          due_date: values.dueDate,
        })
        .eq("id", task.id);
      if (taskErr) throw taskErr;

      const originalIds = new Set(task.contacts.map((c) => c.id));
      const newIds = new Set(assignedIds);
      const toDelete = [...originalIds].filter((id) => !newIds.has(id));
      const toInsert = [...newIds].filter((id) => !originalIds.has(id));

      if (toDelete.length > 0) {
        const { error: delErr } = await supabase
          .from("task_contacts")
          .delete()
          .in("contact_id", toDelete)
          .eq("task_id", task.id);
        if (delErr) throw delErr;
      }
      if (toInsert.length > 0) {
        const { error: insErr } = await supabase.from("task_contacts").insert(
          toInsert.map((contactId) => ({
            task_id: task.id,
            contact_id: contactId,
          })),
        );
        if (insErr) throw insErr;
      }

      if (removedIds.length > 0) {
        await supabase.from("subtasks").delete().in("id", removedIds);
      }
      let insertedSubtasks: Subtask[] = [];
      if (newSubtasks.length > 0) {
        const { data } = await supabase
          .from("subtasks")
          .insert(
            newSubtasks.map((title, i) => ({
              task_id: task.id,
              title,
              completed: false,
              position: existingSubtasks.length + i,
            })),
          )
          .select();
        insertedSubtasks = data ?? [];
      }

      const updated: TaskWithRelations = {
        ...task,
        title: values.title.trim(),
        description: values.description.trim() || null,
        category,
        priority,
        due_date: values.dueDate,
        contacts: contacts.filter((c) => assignedIds.includes(c.id)),
        subtasks: [...existingSubtasks, ...insertedSubtasks],
      };
      toast.success("Task updated");
      onSuccess(updated);
    } catch {
      toast.error("Could not update task. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <TaskFormLayout
        left={<TaskTextFields form={form} />}
        right={
          <>
            <FormGroup label="Priority">
              <PrioritySelector value={priority} onChange={setPriority} />
            </FormGroup>
            <FormGroup label="Assigned to">
              <AssignedToDropdown
                contacts={contacts}
                value={assignedIds}
                onChange={setAssignedIds}
              />
            </FormGroup>
            <FormGroup
              label={
                <>
                  Category
                  <Required />
                </>
              }
            >
              <CategoryDropdown
                value={category}
                onChange={(c) => {
                  setCategory(c);
                  setCategoryError("");
                }}
                error={categoryError}
              />
            </FormGroup>
            <FormGroup label="Subtasks">
              <ExistingSubtasks
                subtasks={existingSubtasks}
                onRemove={removeExisting}
              />
              <SubtaskInput subtasks={newSubtasks} onChange={setNewSubtasks} />
            </FormGroup>
          </>
        }
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              className="max-sm:px-4"
            >
              Cancel <CancelIcon />
            </Button>
            <Button type="submit" disabled={loading} className="max-sm:px-4">
              {loading ? "Saving…" : "Save"} <CheckIcon />
            </Button>
          </>
        }
      />
    </form>
  );
}
