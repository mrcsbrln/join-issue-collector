"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import {
  Contact,
  Priority,
  Category,
  TaskStatus,
  CreatorType,
} from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import PrioritySelector from "./PrioritySelector";
import AssignedToDropdown from "./AssignedToDropdown";
import SubtaskInput from "./SubtaskInput";
import CategoryDropdown from "./CategoryDropdown";
import Button from "@/components/ui/Button";
import {
  CancelIcon,
  CheckIcon,
  FormGroup,
  Required,
  TaskFormLayout,
  TaskFormValues,
  TaskTextFields,
} from "./TaskFormFields";

interface TaskPayload {
  values: TaskFormValues;
  priority: Priority;
  category: Category;
  status: TaskStatus;
  creatorEmail: string | null;
  creatorType: CreatorType;
}

async function insertTaskRecord(payload: TaskPayload): Promise<string> {
  const supabase = createClient();
  const { data: task, error } = await supabase
    .from("tasks")
    .insert({
      title: payload.values.title.trim(),
      description: payload.values.description.trim() || null,
      category: payload.category,
      priority: payload.priority,
      due_date: payload.values.dueDate,
      status: payload.status,
      creator_email: payload.creatorEmail,
      creator_type: payload.creatorType,
    })
    .select("id")
    .single();
  if (error || !task) throw error ?? new Error("Insert failed");
  return task.id;
}

async function insertTaskContacts(taskId: string, assignedIds: string[]) {
  if (assignedIds.length === 0) return;
  const supabase = createClient();
  await supabase.from("task_contacts").insert(
    assignedIds.map((contactId) => ({
      task_id: taskId,
      contact_id: contactId,
    })),
  );
}

async function insertTaskSubtasks(taskId: string, subtasks: string[]) {
  if (subtasks.length === 0) return;
  const supabase = createClient();
  await supabase.from("subtasks").insert(
    subtasks.map((title, position) => ({
      task_id: taskId,
      title,
      completed: false,
      position,
    })),
  );
}

async function insertTask(
  payload: TaskPayload,
  assignedIds: string[],
  subtasks: string[],
) {
  const taskId = await insertTaskRecord(payload);
  await insertTaskContacts(taskId, assignedIds);
  await insertTaskSubtasks(taskId, subtasks);
}

interface AddTaskFormProps {
  contacts: Contact[];
  onSuccess?: () => void;
  onCancel?: () => void;
  initialStatus?: TaskStatus;
}

export default function AddTaskForm({
  contacts,
  onSuccess,
  onCancel,
  initialStatus = "triage",
}: AddTaskFormProps) {
  const [priority, setPriority] = useState<Priority>("medium");
  const [assignedIds, setAssignedIds] = useState<string[]>([]);
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [category, setCategory] = useState<Category | null>(null);
  const [categoryError, setCategoryError] = useState("");
  const [loading, setLoading] = useState(false);

  const form = useForm<TaskFormValues>({
    defaultValues: { title: "", description: "", dueDate: "" },
  });

  function clearForm() {
    form.reset();
    setPriority("medium");
    setAssignedIds([]);
    setSubtasks([]);
    setCategory(null);
    setCategoryError("");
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
      const {
        data: { user },
      } = await supabase.auth.getUser();
      await insertTask(
        {
          values,
          priority,
          category,
          status: initialStatus,
          creatorEmail: user?.email ?? null,
          creatorType: "internal",
        },
        assignedIds,
        subtasks,
      );
      if (onSuccess) {
        onSuccess();
      } else {
        toast.success("Task created!");
      }
      clearForm();
    } catch {
      toast.error("Could not create task. Please try again.");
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
              <SubtaskInput subtasks={subtasks} onChange={setSubtasks} />
            </FormGroup>
          </>
        }
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel ?? clearForm}
              className="max-sm:px-4"
            >
              {onCancel ? "Cancel" : "Clear"} <CancelIcon />
            </Button>
            <Button type="submit" disabled={loading} className="max-sm:px-4">
              {loading ? "Creating…" : "Create Task"} <CheckIcon />
            </Button>
          </>
        }
      />
    </form>
  );
}
