
import { ReactNode } from "react";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface CustomFormFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  description?: string;
  placeholder?: string;
  children?: ReactNode;
  type: string;
  className?: string;
}

function CustomFormField<T extends FieldValues>({
  control,
  name,
  label,
  description = "",
  placeholder = "",
  children,
  type,
  className = "",
}: CustomFormFieldProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem className="w-full min-w-0">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            {children || (
              <Input
                className={cn("w-full", className)}
                placeholder={placeholder}
                {...field}
                value={field.value ?? ""}
                step={type === "number" ? "any" : undefined}
                type={type}
                onChange={(e) =>
                  field.onChange(
                    type === "number" ? (e.target.value === "" ? undefined : e.target.valueAsNumber) : e.target.value,
                  )
                }
              />
            )}
          </FormControl>
          {description ? <FormDescription>{description}</FormDescription> : null}
          {fieldState.error ? (
            <FormMessage>{fieldState.error.message}</FormMessage>
          ) : null}
        </FormItem>
      )}
    />
  );
};

export default CustomFormField;
