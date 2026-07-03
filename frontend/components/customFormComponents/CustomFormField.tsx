
import { ReactNode } from "react";
import {
  FormControl,
  FormDescription,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Controller, Control } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface CustomFormFieldProps {
  control: Control<any>;
  name: string;
  label: string;
  description?: string;
  placeholder?: string;
  children?: ReactNode;
  type: string;
  className?: string;
}

const CustomFormField = ({
  control,
  name,
  label,
  description = "",
  placeholder = "",
  children,
  type,
  className = "",
}: CustomFormFieldProps) => {
  return (
    <Controller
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
                type={type}
                onChange={(e) =>
                  field.onChange(
                    type === "number" ? Number(e.target.value) : e.target.value,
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
