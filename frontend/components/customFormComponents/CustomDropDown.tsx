"use client";
import React, { useEffect, useMemo } from "react";
import Select from "react-select";
import {
  Controller,
  Control,
  FieldErrors,
  FieldValues,
  ControllerRenderProps,
} from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

interface CustomDropDownProps {
  control: Control<any>;
  name: string;
  description?: string;
  placeholder?: string;
  label: string;
  options: Array<string>;
  className?: string;
  errors: FieldErrors<FieldValues>;
  isClearable?: boolean;
  isDisabled?: boolean;
  emptyMessage?: string;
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
  field: ControllerRenderProps<any, string>;
  name: string;
  options: string[];
  placeholder: string;
  className: string;
  isClearable: boolean;
  isDisabled: boolean;
  emptyMessage?: string;
}

function SelectField({
  field,
  name,
  options,
  placeholder,
  className,
  isClearable,
  isDisabled,
  emptyMessage,
}: SelectFieldProps) {
  const selectOptions = useMemo(
    () => options.map((option) => ({ value: option, label: option })),
    [options],
  );

  useEffect(() => {
    if (field.value && !options.includes(field.value)) {
      field.onChange("");
    }
  }, [field, options]);

  const selected =
    field.value && options.includes(field.value)
      ? { value: field.value, label: field.value }
      : null;

  return (
    <Select
      inputId={name}
      instanceId={name}
      options={selectOptions}
      value={selected}
      onChange={(selectedOption) => field.onChange(selectedOption?.value ?? "")}
      onBlur={field.onBlur}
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
      menuPosition="fixed"
      noOptionsMessage={() =>
        emptyMessage ?? "No matches — try a different search"
      }
    />
  );
}

const CustomDropDown: React.FC<CustomDropDownProps> = ({
  control,
  name,
  label,
  description = "",
  placeholder = "Type to search…",
  options,
  className = "",
  errors,
  isClearable = false,
  isDisabled = false,
  emptyMessage,
}) => {
  const error = errors[name]?.message;

  return (
    <FormItem className="w-full min-w-0">
      <FormLabel>{label}</FormLabel>
      <FormControl>
        <Controller
          name={name}
          control={control}
          render={({ field }) => (
            <SelectField
              field={field}
              name={name}
              options={options}
              placeholder={placeholder}
              className={className}
              isClearable={isClearable}
              isDisabled={isDisabled}
              emptyMessage={emptyMessage}
            />
          )}
        />
      </FormControl>
      <FormDescription>{description}</FormDescription>
      {error && <FormMessage>{error as string}</FormMessage>}
    </FormItem>
  );
};

export default CustomDropDown;
