"use client";
import { useMemo } from "react";
import Select from "react-select";
import type {
  Control,
  FieldPath,
  FieldValues,
} from "react-hook-form";
import {
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  useFormField,
} from "@/components/ui/form";

interface CustomDropDownProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  description?: string;
  placeholder?: string;
  label: string;
  options: Array<string>;
  className?: string;
  isClearable?: boolean;
  isDisabled?: boolean;
  emptyMessage?: string;
  onValueChange?: (value: string) => void;
}

const selectStyles = {
  control: (base: Record<string, unknown>, state: { isDisabled: boolean }) => ({
    ...base,
    borderColor: "#c5d4cb",
    borderRadius: "0.75rem",
    minHeight: 42,
    backgroundColor: state.isDisabled ? "#f0ebe3" : "#FAF7F2",
    opacity: state.isDisabled ? 0.7 : 1,
    boxShadow: "none",
    "&:hover": { borderColor: state.isDisabled ? "#c5d4cb" : "#2D5A42" },
  }),
  menuPortal: (base: Record<string, unknown>) => ({ ...base, zIndex: 60 }),
  menu: (base: Record<string, unknown>) => ({
    ...base,
    borderRadius: "0.75rem",
    overflow: "hidden",
  }),
  option: (
    base: Record<string, unknown>,
    state: { isSelected: boolean; isFocused: boolean },
  ) => ({
    ...base,
    backgroundColor: state.isSelected
      ? "#2D5A42"
      : state.isFocused
        ? "#E4EBE6"
        : undefined,
    color: state.isSelected ? "#FAF7F2" : "#2C2419",
  }),
};

interface SelectFieldProps {
  value: unknown;
  onChange: (value: string) => void;
  onBlur: () => void;
  inputRef: (instance: unknown) => void;
  options: string[];
  placeholder: string;
  className: string;
  isClearable: boolean;
  isDisabled: boolean;
  emptyMessage?: string;
}

function SelectField({
  value,
  onChange,
  onBlur,
  inputRef,
  options,
  placeholder,
  className,
  isClearable,
  isDisabled,
  emptyMessage,
}: SelectFieldProps) {
  const { formItemId, formMessageId, error } = useFormField();
  const selectOptions = useMemo(
    () => options.map((option) => ({ value: option, label: option })),
    [options],
  );

  return (
    <Select
      inputId={formItemId}
      instanceId={formItemId}
      ref={inputRef}
      aria-invalid={Boolean(error)}
      aria-errormessage={error ? formMessageId : undefined}
      options={selectOptions}
      value={selectOptions.find((option) => option.value === value) ?? null}
      onChange={(selectedOption) => onChange(selectedOption?.value ?? "")}
      onBlur={onBlur}
      placeholder={
        isDisabled
          ? emptyMessage ?? "Select the previous field first"
          : options.length === 0
            ? emptyMessage ?? "No options available"
            : placeholder
      }
      className={className}
      classNamePrefix="agrivision-select"
      styles={selectStyles}
      isClearable={isClearable}
      isSearchable
      isDisabled={isDisabled || options.length === 0}
      menuPortalTarget={typeof document !== "undefined" ? document.body : null}
      menuPlacement="auto"
      menuPosition="fixed"
      noOptionsMessage={() => "No matches — try a different search"}
    />
  );
}

function CustomDropDown<T extends FieldValues>({
  control,
  name,
  label,
  description = "",
  placeholder = "Type to search…",
  options,
  className = "",
  isClearable = false,
  isDisabled = false,
  emptyMessage,
  onValueChange,
}: CustomDropDownProps<T>) {
  return (
    <FormField
      name={name}
      control={control}
      render={({ field }) => (
        <FormItem className="w-full min-w-0">
          <FormLabel>{label}</FormLabel>
          <SelectField
            value={field.value}
            onChange={(value) => {
              if (field.value === value) return;
              field.onChange(value);
              onValueChange?.(value);
            }}
            onBlur={field.onBlur}
            inputRef={field.ref}
            options={options}
            placeholder={placeholder}
            className={className}
            isClearable={isClearable}
            isDisabled={isDisabled}
            emptyMessage={emptyMessage}
          />
          {description && <FormDescription>{description}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default CustomDropDown;
