import { useState } from 'react'

/** Why each field is wrong, if it is: a message, or null/undefined for a field that's fine. */
export type FieldErrors<Fields> = Partial<Record<keyof Fields, string | null>>

/** What useForm returns. */
export type Form<Fields extends object> = ReturnType<typeof useForm<Fields>>

/**
 * The state of a form's fields, with validation. Errors stay hidden until the user first tries to submit, not
 * from the first keystroke; after that they update as the user types.
 *
 *   const form = useForm({ name: '' }, ({ name }) => ({ name: name.trim() ? null : 'Enter a name.' }))
 *   <TextField label="Name" {...form.field('name')} />
 *   async function onSubmit() {
 *     const fields = form.validated()        // shows the errors; null if there are any
 *     if (fields && await save(fields)) form.reset()
 *   }
 *
 * `validate` is a pure function of the fields, so it can be shared with, and tested apart from, the view.
 */
export function useForm<Fields extends object>(initial: Fields, validate: (fields: Fields) => FieldErrors<Fields> = () => ({})) {
  const [fields, setFields] = useState(initial)
  const [showErrors, setShowErrors] = useState(false)

  const errors = validate(fields)
  const valid = Object.values(errors).every(error => !error)

  function set<K extends keyof Fields>(key: K, value: Fields[K]) {
    setFields(current => ({ ...current, [key]: value }))
  }

  return {
    fields,
    set,

    /**
     * Props for the field's input, to spread onto TextField or SelectField: its value, onChange and (once shown)
     * error.
     */
    field<K extends keyof Fields>(key: K) {
      return {
        value: fields[key],
        onChange: (value: Fields[K]) => set(key, value),
        error: showErrors ? (errors[key] ?? null) : null,
      }
    },

    /** Shows any errors from now on, and returns the fields if there are none; null if there are. */
    validated(): Fields | null {
      setShowErrors(true)
      return valid ? fields : null
    },

    /** Empties the form for the next entry, errors hidden again. */
    reset() {
      setFields(initial)
      setShowErrors(false)
    },
  }
}
