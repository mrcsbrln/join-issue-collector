"use client";

import { Droppable } from "@hello-pangea/dnd";
import { TaskWithRelations, TaskStatus } from "@/lib/types";

import TaskCard from "./TaskCard";

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path
        d="M7 1V13M1 7H13"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="bg-[#E7E7E7] border border-dashed border-[#A8A8A8] rounded-control h-12 flex items-center justify-center">
      <span className="text-sm text-ink-soft">No tasks {label}</span>
    </div>
  );
}

interface KanbanColumnProps {
  status: TaskStatus;
  title: string;
  tasks: TaskWithRelations[];
  onAdd: () => void;
  onTaskSelect: (task: TaskWithRelations) => void;
  onMove: (taskId: string, newStatus: TaskStatus) => void;
}

export default function KanbanColumn({
  status,
  title,
  tasks,
  onAdd,
  onTaskSelect,
  onMove,
}: KanbanColumnProps) {
  const showPlusButton = status !== "done";

  return (
    <div className="flex flex-col gap-4 min-w-0 lg:min-w-44 lg:flex-1">
      <div className="flex items-center justify-between gap-2 h-8">
        <h2 className="text-lg font-semibold tracking-[-0.01em] text-ink-soft whitespace-nowrap">
          {title}
        </h2>
        {showPlusButton && (
          <button
            type="button"
            onClick={onAdd}
            aria-label={`Add task to ${title}`}
            className="size-8 shrink-0 flex items-center justify-center text-ink-soft border border-border rounded-chip hover:border-blue hover:text-blue transition-colors duration-100 cursor-pointer bg-white"
          >
            <PlusIcon />
          </button>
        )}
      </div>

      <Droppable droppableId={status}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex flex-col gap-4 min-h-12 rounded-card transition-colors duration-100 ${snapshot.isDraggingOver ? "bg-blue/5" : ""}`}
          >
            {tasks.length === 0 && !snapshot.isDraggingOver && (
              <EmptyState label={title} />
            )}
            {tasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                onSelect={() => onTaskSelect(task)}
                onMove={onMove}
              />
            ))}
            <div
              className={
                snapshot.isDraggingOver
                  ? "border border-dashed border-[#A8A8A8] rounded-card overflow-hidden"
                  : ""
              }
            >
              {provided.placeholder}
            </div>
          </div>
        )}
      </Droppable>
    </div>
  );
}
