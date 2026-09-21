import { useState } from "react";

export default function EditableText({ value, editable, onSave, placeholder, className, tag }) {
  const [editing, setEditing] = useState(false);
  const Tag = tag || "span";

  if (!editable) {
    return <Tag className={className}>{value || placeholder}</Tag>;
  }
  if (!editing) {
    return (
      <Tag
        className={(className || "") + " editable"}
        onClick={() => setEditing(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setEditing(true);
          }
        }}
        role="button"
        tabIndex={0}
        title="Clique para editar"
        aria-label={`Editar ${value || placeholder}`}
      >
        {value || placeholder}
      </Tag>
    );
  }
  return (
    <input
      className={(className || "") + " edit-input"}
      autoFocus
      defaultValue={value}
      onBlur={(e) => {
        setEditing(false);
        const v = e.target.value.trim();
        if (v && v !== value) onSave(v);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") setEditing(false);
      }}
    />
  );
}
