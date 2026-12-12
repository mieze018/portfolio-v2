import { useForm } from '@formspree/react'
import { Center } from 'components/Atoms/Center'
import { LabelText } from 'components/Atoms/LabelText'
import { Separator } from 'components/Atoms/Separator'
import type { formFieldType } from 'components/Molecules/ContactForm'
import { ContactForm } from 'components/Molecules/ContactForm'
import { cva, tw } from 'libs/component-factory'
import type { contactDataType } from 'libs/contentTypes'
import { useCloudflareContact } from 'libs/hooks/useCloudflareContact'
import { getProperties } from 'libs/notionProperties'
import { mail } from 'libs/site'
import { useTranslation } from 'libs/useTranslation'
import { GoMail } from 'react-icons/go'
import { IoMdPaperPlane } from 'react-icons/io'

const Wrapper = tw(
  'div',
  cva(
    // Why: v4 では leading-7 が --tw-leading CSS変数として全子孫にカスケードするため、
    //      md:text-sm が v3 の様に line-height: 1.25rem を上書きしない。
    //      md:leading-5 を明示して v3 の挙動 (text-sm の既定行高 1.25rem) を復元する。
    'px-5 text-xs leading-7 md:text-sm md:leading-5 max-w-(--breakpoint-sm) mb-24 grid gap-12 text-left mx-auto gap-y-16'
  )
)
const MailWrapper = tw(
  'div',
  // Why: 親の md:leading-5 が --tw-leading=1.25rem にカスケードするが、
  //      text-lg の v3 既定行高は 1.75rem だったので md:leading-7 で明示的に復元する。
  cva('text-lg md:leading-7 select-all mb-4 m-auto flex items-center justify-center')
)
const IconWrapper = tw(
  'div',
  // Why: text-xl の v3 既定行高 1.75rem を md: で明示的に保持する (MailWrapper と同様の理由)。
  cva('py-4 text-xl md:leading-7 m-auto flex items-center justify-center')
)

const FormspreeContactForm = ({ formId, fields }: { formId: string; fields: formFieldType[] }) => {
  const [state, handleSubmit] = useForm(formId)
  return <ContactForm state={state} handleSubmit={handleSubmit} formFields={fields} />
}

const CloudflareContactForm = ({
  siteKey,
  fields,
}: {
  siteKey: string
  fields: formFieldType[]
}) => {
  const { state, error, handleSubmit, container } = useCloudflareContact(siteKey)
  return (
    <ContactForm
      state={state}
      error={error}
      handleSubmit={handleSubmit}
      formFields={[{ label: 'Email', type: 'email', name: 'email', required: true }, ...fields]}
      verification={<div ref={container} />}
    />
  )
}

type ContactProps = contactDataType & { formId: string; turnstileSiteKey?: string }

const ActiveContactContent = ({ fallbackData, formId, turnstileSiteKey }: ContactProps) => {
  const { workAcceptanceStatus } = fallbackData
  const { tb } = useTranslation('common')
  const formFields = [
    { label: tb('messageLabel').en, type: 'textarea', name: 'message', required: true },
  ]

  return (
    <Wrapper>
      <Center className="flex flex-col items-center justify-center">
        <div>
          {getProperties(workAcceptanceStatus, {
            name: 'ja',
            type: 'rich_text',
          })}
        </div>

        <div>
          {getProperties(workAcceptanceStatus, {
            name: 'en',
            type: 'rich_text',
          })}
        </div>
      </Center>
      <Separator />
      <div>
        <IconWrapper>
          <LabelText aria-label="Email">
            <GoMail />
          </LabelText>
        </IconWrapper>
        <MailWrapper>{mail}</MailWrapper>
      </div>
      <Separator />
      <div>
        <IconWrapper>
          <LabelText aria-label="mail form">
            <IoMdPaperPlane />
          </LabelText>
        </IconWrapper>
        {turnstileSiteKey ? (
          <CloudflareContactForm siteKey={turnstileSiteKey} fields={formFields} />
        ) : (
          <FormspreeContactForm formId={formId} fields={formFields} />
        )}
      </div>
    </Wrapper>
  )
}

export const ContactContent = (props: ContactProps) => {
  if (!props.formId && !props.turnstileSiteKey) {
    return (
      <Wrapper>
        <p>
          {getProperties(props.fallbackData.workAcceptanceStatus, {
            name: 'ja',
            type: 'rich_text',
          })}
        </p>
        <p>
          {getProperties(props.fallbackData.workAcceptanceStatus, {
            name: 'en',
            type: 'rich_text',
          })}
        </p>
        <MailWrapper>{mail}</MailWrapper>
        <p>お問い合わせはメールアドレスへお願いいたします。</p>
      </Wrapper>
    )
  }
  return <ActiveContactContent {...props} />
}
