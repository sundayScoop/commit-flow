import { useState } from 'react'

/** Why each field is wrong, if it is: a message, or null/undefined for a field that's fine. */
export type FieldErrors<Fields> = Partial<Record<keyof Fields, string | null>>

/**
 * A form's fields and validation. Errors stay hidden until the first try to submit.
 *
 *   const form = useForm({ name: '' }, ({ name }) => ({ name: name.trim() ? null : 'Enter a name.' }))
 *   <TextField label="Name" {...form.field('name')} />
 *   const fields = form.validated() // shows the errors; null if there are any
 */
export function useForm<Fields extends object>(initial: Fields, validate: (fields: Fields) => FieldErrors<Fields>) {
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

    /** Props to spread onto the field's input. */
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
