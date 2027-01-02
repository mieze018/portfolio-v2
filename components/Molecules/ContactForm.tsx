import { Center } from 'components/Atoms/Center'
import { LabelText } from 'components/Atoms/LabelText'
import { PrimaryButton } from 'components/Atoms/PrimaryButton'
import { Textarea } from 'components/Atoms/Textarea'
import { TextInput } from 'components/Atoms/TextInput'
import { cva, tw } from 'libs/component-factory'
import { useTranslation } from 'libs/useTranslation'
import type { FormEvent } from 'react'

const Form = tw('form', cva('grid gap-4 w-full md:w-g-61vw m-auto max-w-(--breakpoint-sm)'))
const RequiredMarkSpan = tw('span', cva('text-main px-1'))
const Label = tw('label', cva('flex items-center gap-2 py-1'))
const RequiredMark = () => <RequiredMarkSpan>*</RequiredMarkSpan>

export type formFieldType = {
  label: string
  type: string
  name: string
  pattern?: string
  placeholder?: string
  required: boolean
  checked?: boolean
  onChange?: () => void
}

type formStateType = { submitting: boolean; succeeded: boolean }

export type contactFormType = {
  state: formStateType
  handleSubmit: (e: FormEvent<HTMLFormElement>) => void
  formFields: formFieldType[]
  verification?: React.ReactNode
  error?: string
}

/**
 * フォーム表示のプレゼンテーショナルコンポーネント
 *
 * Why: 送信と状態管理は呼び出し元（ContactContent）が担い、
 * このコンポーネントは受け取った state を表示するだけに専念する。
 * これにより Storybook から state.succeeded 等の分岐を自由にテストできる。
 */
export const ContactForm = ({
  state,
  handleSubmit,
  formFields,
  verification,
  error,
}: contactFormType) => {
  const { tb } = useTranslation('common')

  if (state.succeeded)
    return (
      <Center className="flex-wrap">
        <div>{tb('messageSendThankYou').ja}</div>
        <div>{tb('messageSendThankYou').en}</div>
      </Center>
    )
  return (
    <Form onSubmit={handleSubmit}>
      {formFields.map(
        ({ label, type, name, pattern, placeholder, required, checked, onChange }) => {
          if (type === 'textarea')
            return (
              <div key={name}>
                <Label htmlFor={name}>
                  <LabelText>{label}</LabelText>
                  {required && <RequiredMark />}
                </Label>
                <Textarea
                  id={name}
                  name={name}
                  placeholder={placeholder}
                  required={required}
                  onChange={onChange}
                />
              </div>
            )
          if (type === 'checkbox')
            return (
              <div key={name}>
                <Label htmlFor={name}>
                  <input
                    id={name}
                    name={name}
                    type={type}
                    placeholder={placeholder}
                    required={required}
                    className="w-4 h-4 p-2 border rounded-md border-Azure"
                    onChange={onChange}
                    checked={checked}
                  />
                  <LabelText>{label}</LabelText>
                  {required && <RequiredMark />}
                </Label>
              </div>
            )
          return (
            <div key={name}>
              <Label htmlFor={name}>
                {label}
                {required && <RequiredMark />}
              </Label>
              <TextInput
                pattern={pattern}
                id={name}
                type={type}
                name={name}
                placeholder={placeholder}
                required={required}
                onChange={onChange}
              />
            </div>
          )
        }
      )}
      {verification}
      {error && <p role="alert">{error}</p>}
      <PrimaryButton type="submit" disabled={state.submitting}>
        {tb('messageSend').en}
      </PrimaryButton>
    </Form>
  )
}
