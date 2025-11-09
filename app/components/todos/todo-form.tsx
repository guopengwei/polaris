import type { SubmissionResult } from "@conform-to/react";
import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { Form, useNavigation } from "react-router";
import { LoadingButton } from "~/components/forms";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Textarea } from "~/components/ui/textarea";
import { todoSchema } from "~/lib/validations/todo";

interface TodoFormProps {
  patientId: string;
  actionData?: SubmissionResult<string[]> | undefined;
}

export function TodoForm({ patientId, actionData }: TodoFormProps) {
  const [form, fields] = useForm({
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: todoSchema });
    },
    lastResult: actionData,
    constraint: getZodConstraint(todoSchema),
    shouldRevalidate: "onInput",
  });

  const navigation = useNavigation();
  const isSubmitting =
    navigation.state !== "idle" &&
    navigation.formData?.get("intent") === "create";

  const intent = fields.intent ?? { name: "intent", id: "intent" };
  const patientIdField = fields.patientId ?? {
    name: "patientId",
    id: "patientId",
  };
  const title = fields.title ?? { name: "title", id: "title" };
  const priority = fields.priority ?? { name: "priority", id: "priority" };
  const category = fields.category ?? { name: "category", id: "category" };
  const dueDate = fields.dueDate ?? { name: "dueDate", id: "dueDate" };
  const notes = fields.notes ?? { name: "notes", id: "notes" };

  return (
    <Form method="POST" className="space-y-4" {...getFormProps(form)}>
      <input
        {...getInputProps(intent, { type: "hidden" })}
        defaultValue="create"
      />
      <input
        {...getInputProps(patientIdField, { type: "hidden" })}
        defaultValue={patientId}
      />

      <div className="space-y-2">
        <Label htmlFor={title.id}>Task Title</Label>
        <Input
          {...getInputProps(title, { type: "text" })}
          placeholder="Enter task description"
        />
        {fields.title?.errors && (
          <p className="text-destructive text-xs" role="alert">
            {fields.title.errors.join(", ")}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor={priority.id}>Priority</Label>
          <Select
            name={priority.name}
            defaultValue={
              typeof priority.initialValue === "string"
                ? priority.initialValue
                : "normal"
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>
          {fields.priority?.errors && (
            <p className="text-destructive text-xs" role="alert">
              {fields.priority.errors.join(", ")}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor={category.id}>Category</Label>
          <Select
            name={category.name}
            defaultValue={
              typeof category.initialValue === "string"
                ? category.initialValue
                : "other"
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="medication">Medication</SelectItem>
              <SelectItem value="appointment">Appointment</SelectItem>
              <SelectItem value="exercise">Exercise</SelectItem>
              <SelectItem value="diet">Diet</SelectItem>
              <SelectItem value="lab_work">Lab Work</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
          {fields.category?.errors && (
            <p className="text-destructive text-xs" role="alert">
              {fields.category.errors.join(", ")}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={dueDate.id}>Due Date (Optional)</Label>
        <Input {...getInputProps(dueDate, { type: "datetime-local" })} />
        {fields.dueDate?.errors && (
          <p className="text-destructive text-xs" role="alert">
            {fields.dueDate.errors.join(", ")}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor={notes.id}>Notes (Optional)</Label>
        <Textarea
          {...getInputProps(notes, { type: "text" })}
          placeholder="Add additional details or instructions"
          rows={3}
        />
        {fields.notes?.errors && (
          <p className="text-destructive text-xs" role="alert">
            {fields.notes.errors.join(", ")}
          </p>
        )}
      </div>

      <LoadingButton
        buttonText="Add Task"
        loadingText="Adding..."
        isPending={isSubmitting}
        className="w-full"
      />
    </Form>
  );
}
