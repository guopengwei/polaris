import type { SubmissionResult } from "@conform-to/react";
import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { useMemo } from "react";
import { Form, useNavigation } from "react-router";
import { ErrorList, LoadingButton } from "~/components/forms";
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
import { useTaskTimeZone } from "~/lib/hooks/use-task-time-zone";
import { useTranslations } from "~/lib/i18n/context";
import { createTodoSchema } from "~/lib/validations/todo";

interface PatientOption {
  id: string;
  name: string;
}

interface TodoFormProps {
  patientId: string;
  patientOptions?: PatientOption[];
  isPatient: boolean;
  operationId: string;
  actionData?: SubmissionResult<string[]> | undefined;
}

export function TodoForm({
  patientId,
  patientOptions,
  isPatient,
  actionData,
  operationId,
}: TodoFormProps) {
  const dictionary = useTranslations();
  const {
    todos: { form: t, filters },
  } = dictionary;
  const todoSchema = useMemo(() => createTodoSchema(dictionary), [dictionary]);
  const [form, fields] = useForm({
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: todoSchema });
    },
    lastResult: actionData,
    constraint: getZodConstraint(todoSchema),
    shouldRevalidate: "onInput",
  });

  const timeZone = useTaskTimeZone();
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
      <input type="hidden" name="operationId" value={operationId} />
      <ErrorList errors={form.errors} />
      <input
        {...getInputProps(intent, { type: "hidden" })}
        defaultValue="create"
      />
      {isPatient ? (
        <input
          {...getInputProps(patientIdField, { type: "hidden" })}
          defaultValue={patientId}
        />
      ) : (
        <div className="space-y-2">
          <Label htmlFor={patientIdField.id}>{t.patient}</Label>
          <Select
            name={patientIdField.name}
            defaultValue={
              (typeof patientIdField.initialValue === "string" &&
                patientIdField.initialValue) ||
              patientOptions?.at(0)?.id
            }
            disabled={!patientOptions?.length}
          >
            <SelectTrigger
              id={patientIdField.id}
              aria-invalid={!!fields.patientId?.errors}
              aria-describedby={
                fields.patientId?.errors ? fields.patientId.errorId : undefined
              }
            >
              <SelectValue placeholder={t.selectPatient} />
            </SelectTrigger>
            <SelectContent>
              {patientOptions?.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fields.patientId?.errors && (
            <p
              id={fields.patientId.errorId}
              className="text-destructive text-xs"
              role="alert"
            >
              {fields.patientId.errors.join(", ")}
            </p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor={title.id}>{t.taskTitle}</Label>
        <Input
          {...getInputProps(title, { type: "text" })}
          placeholder={t.taskTitlePlaceholder}
        />
        {fields.title?.errors && (
          <p className="text-destructive text-xs" role="alert">
            {fields.title.errors.join(", ")}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor={priority.id}>{t.priority}</Label>
          <Select
            name={priority.name}
            defaultValue={
              typeof priority.initialValue === "string"
                ? priority.initialValue
                : "normal"
            }
          >
            <SelectTrigger
              id={priority.id}
              aria-invalid={!!fields.priority?.errors}
              aria-describedby={
                fields.priority?.errors ? fields.priority.errorId : undefined
              }
            >
              <SelectValue placeholder={t.selectPriority} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">{filters.low}</SelectItem>
              <SelectItem value="normal">{filters.normal}</SelectItem>
              <SelectItem value="high">{filters.high}</SelectItem>
              <SelectItem value="urgent">{filters.urgent}</SelectItem>
            </SelectContent>
          </Select>
          {fields.priority?.errors && (
            <p
              id={fields.priority.errorId}
              className="text-destructive text-xs"
              role="alert"
            >
              {fields.priority.errors.join(", ")}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor={category.id}>{t.category}</Label>
          <Select
            name={category.name}
            defaultValue={
              typeof category.initialValue === "string"
                ? category.initialValue
                : "other"
            }
          >
            <SelectTrigger
              id={category.id}
              aria-invalid={!!fields.category?.errors}
              aria-describedby={
                fields.category?.errors ? fields.category.errorId : undefined
              }
            >
              <SelectValue placeholder={t.selectCategory} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="medication">{filters.medication}</SelectItem>
              <SelectItem value="appointment">{filters.appointment}</SelectItem>
              <SelectItem value="exercise">{filters.exercise}</SelectItem>
              <SelectItem value="diet">{filters.diet}</SelectItem>
              <SelectItem value="lab_work">{filters.labWork}</SelectItem>
              <SelectItem value="other">{filters.other}</SelectItem>
            </SelectContent>
          </Select>
          {fields.category?.errors && (
            <p
              id={fields.category.errorId}
              className="text-destructive text-xs"
              role="alert"
            >
              {fields.category.errors.join(", ")}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={dueDate.id}>{t.dueDate}</Label>
        <Input
          {...getInputProps(dueDate, { type: "datetime-local" })}
          disabled={!timeZone}
          aria-describedby={timeZone ? `${dueDate.id}-zone` : undefined}
        />
        <input type="hidden" name="dueDateZone" value={timeZone} />
        {timeZone ? (
          <p
            id={`${dueDate.id}-zone`}
            className="text-muted-foreground text-xs"
          >
            {timeZone}
          </p>
        ) : null}
        {fields.dueDate?.errors && (
          <p className="text-destructive text-xs" role="alert">
            {fields.dueDate.errors.join(", ")}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor={notes.id}>{t.notes}</Label>
        <Textarea
          {...getInputProps(notes, { type: "text" })}
          placeholder={t.notesPlaceholder}
          rows={3}
        />
        {fields.notes?.errors && (
          <p className="text-destructive text-xs" role="alert">
            {fields.notes.errors.join(", ")}
          </p>
        )}
      </div>

      <LoadingButton
        buttonText={t.addTask}
        loadingText={t.addingTask}
        isPending={isSubmitting}
        className="w-full"
      />
    </Form>
  );
}
