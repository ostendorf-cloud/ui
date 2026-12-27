// SPDX-License-Identifier: Apache-2.0

// The operator of a site: the person the imprint names and the controller of the privacy policy. No
// repository and no image holds these values. A deployment sets them at run time.

export interface Operator {
  name: string
  street: string
  postalCode: string
  city: string
  email: string
  country?: string
  phone?: string
  representative?: string
  register?: string
  vatId?: string
  contentResponsible?: string
  dataProtection?: string
}

// The placeholders of static-server for the variables operator_* of the manifest. Each one is one
// whole string: static-server does not find a marker that code builds from parts. An app imports
// these constants only when its manifest declares every variable.
export const operatorPlaceholders: Operator = {
  name: 'https://__ss_operator_name__.invalid',
  street: 'https://__ss_operator_street__.invalid',
  postalCode: 'https://__ss_operator_postal_code__.invalid',
  city: 'https://__ss_operator_city__.invalid',
  email: 'https://__ss_operator_email__.invalid',
  country: 'https://__ss_operator_country__.invalid',
  phone: 'https://__ss_operator_phone__.invalid',
  representative: 'https://__ss_operator_representative__.invalid',
  register: 'https://__ss_operator_register__.invalid',
  vatId: 'https://__ss_operator_vat_id__.invalid',
  contentResponsible: 'https://__ss_operator_content_responsible__.invalid',
  dataProtection: 'https://__ss_operator_data_protection__.invalid',
}

/** The placeholder of the variable privacy_self_hosting. */
export const selfHostingPlaceholder = 'https://__ss_privacy_self_hosting__.invalid'

/** The placeholder of the variable privacy_hetzner_hosting. */
export const hetznerHostingPlaceholder = 'https://__ss_privacy_hetzner_hosting__.invalid'

/** The placeholder of the variable privacy_cloudflare. */
export const cloudflarePlaceholder = 'https://__ss_privacy_cloudflare__.invalid'

/** The placeholder of the variable privacy_hetzner_mail. */
export const hetznerMailPlaceholder = 'https://__ss_privacy_hetzner_mail__.invalid'

/** The placeholder of the variable privacy_hetzner_database_backup_days. */
export const hetznerDatabaseBackupDaysPlaceholder =
  'https://__ss_privacy_hetzner_database_backup_days__.invalid'

/** The placeholder of the variable privacy_hetzner_file_backup_days. */
export const hetznerFileBackupDaysPlaceholder =
  'https://__ss_privacy_hetzner_file_backup_days__.invalid'

/** The placeholder of the variable privacy_hetzner_file_lock_days. */
export const hetznerFileLockDaysPlaceholder =
  'https://__ss_privacy_hetzner_file_lock_days__.invalid'

/** Whether the values that a legal page cannot do without are set. */
export function isComplete(operator: Operator): boolean {
  const { name, street, postalCode, city, email } = operator
  return [name, street, postalCode, city, email].every(Boolean)
}
