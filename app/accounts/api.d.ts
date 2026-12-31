// SPDX-License-Identifier: Apache-2.0
// accounts-go v0.9.0 (e9bc590bace7342a4abf598115d34e95693789a7) api/openapi.yaml, openapi-typescript 7.13.0 --default-non-nullable false without comments, binary images as Blob.

export interface paths {
  '/v1/mobile/authorizations': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['AuthorizeMobile']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/mobile/tokens': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['ExchangeMobileCode']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/mobile/tokens/refresh': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['RefreshMobileSession']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/mobile/tokens/revoke': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['RevokeMobileSession']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/invitations': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get: operations['ListInvitations']
    put?: never
    post: operations['CreateInvitation']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/invitations/{id}': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post?: never
    delete: operations['RevokeInvitation']
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/invitations/preview': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['PreviewInvitation']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/invitations/confirmations': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['RequestInvitationConfirmation']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/invitations/accept': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['AcceptInvitation']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/profile': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get: operations['GetProfile']
    put: operations['SetDisplayName']
    post?: never
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/profile/picture': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put: operations['PutPicture']
    post?: never
    delete: operations['DeletePicture']
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/{account_id}/pictures/{picture_version}': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get: operations['GetPicture']
    put?: never
    post?: never
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/sign-in-methods': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get: operations['SignInMethods']
    put?: never
    post?: never
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/sign-in-methods': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get: operations['AccountSignInMethods']
    put?: never
    post?: never
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/deletion': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get: operations['GetDeletion']
    put?: never
    post: operations['DeleteAccount']
    delete: operations['WithdrawDeletion']
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/account-deletions/preview': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['PreviewDeletion']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/account-deletions/confirm': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['ConfirmDeletion']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/deletion/passkeys/begin': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['BeginDeletionPasskey']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/deletion/passkeys/finish': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['FinishDeletionPasskey']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/deletion/oidc/start': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['StartDeletionOIDC']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/credential-changes/passkeys/begin': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['BeginCredentialPasskey']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/credential-changes/passkeys/finish': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['FinishCredentialPasskey']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/credential-changes/oidc/start': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['StartCredentialOIDC']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/totp/recovery-codes': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['RegenerateRecoveryCodes']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/oidc/unlink': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['UnlinkOIDC']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/api-keys': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get: operations['ListAPIKeys']
    put?: never
    post: operations['CreateAPIKey']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/api-keys/{id}': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post?: never
    delete: operations['RevokeAPIKey']
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/email-confirmation': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['RequestEmailConfirmation']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/email-confirmations/confirm': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['ConfirmEmail']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/email-sign-ins': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['RequestEmailSignIn']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/email-sign-ins/confirm': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['ConfirmEmailSignIn']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/password-resets': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['RequestPasswordReset']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/password-resets/confirm': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['ResetPassword']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['Signup']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/sessions': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get: operations['listSessions']
    put?: never
    post: operations['Login']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/sessions/current': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get: operations['Current']
    put?: never
    post?: never
    delete: operations['Logout']
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/sessions/logout-all': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['logoutAll']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/sessions/logout-others': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['logoutOthers']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/password': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['ChangePassword']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/sessions/complete': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['CompleteLogin']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/totp-enrollments': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['BeginTOTP']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/totp-enrollments/confirm': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['ConfirmTOTP']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/totp/disable': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['DisableTOTP']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/passkeys/registration/begin': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['BeginRegistration']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/passkeys/registration/finish': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['FinishRegistration']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/sessions/passkeys/begin': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['BeginPasskeyLogin']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/sessions/passkeys/finish': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['FinishPasskeyLogin']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/passkeys': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get: operations['ListPasskeys']
    put?: never
    post?: never
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/passkeys/{credentialId}': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post?: never
    delete: operations['RemovePasskey']
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/sessions/oidc/start': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['StartOIDC']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/accounts/current/oidc/start': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['StartOIDCLink']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/oidc/results': {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    get?: never
    put?: never
    post: operations['takeOIDCResult']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
  '/v1/oidc/{provider}/callback': {
    parameters: {
      query?: never
      header?: never
      path: {
        provider: string
      }
      cookie?: never
    }
    get: operations['OIDCCallback']
    put?: never
    post: operations['AppleCallback']
    delete?: never
    options?: never
    head?: never
    patch?: never
    trace?: never
  }
}
export type webhooks = Record<string, never>
export interface components {
  schemas: {
    MobileAuthorization: {
      response_type: 'code'
      client_id: string
      redirect_uri: string
      state: string
      code_challenge_method: 'S256'
      code_challenge: string
    }
    MobileCallback: {
      callback_url: string
    }
    MobileExchange: {
      client_id: string
      redirect_uri: string
      code: string
      code_verifier: string
    }
    MobileRefresh: {
      client_id: string
      refresh_token: string
    }
    MobilePair: {
      token_type: 'Bearer'
      access_token: string
      refresh_token: string
      access_expires_at: string
      refresh_expires_at: string
    }
    EmailLoginInput: {
      email: components['schemas']['Email']
      invited_signup?: components['schemas']['InvitedSignup']
    }
    InvitedSignup: {
      token: string
      confirmation?: string
    }
    InvitationConfirmationInput: {
      token: string
      locale?: 'de' | 'en'
    }
    InvitationProof: {
      token?: string
      confirmation?: string
    }
    InvitationInput: {
      delivery: 'link' | 'mail'
      email?: string
      locale?: 'de' | 'en'
      max_uses?: number
      expires_at: string
      inviter: string
      purpose: string
      payload: unknown
      scope?: string
    }
    InvitationMetadata: {
      id: string
      delivery: string
      inviter: string
      purpose: string
      uses: number
      max_uses: number
      expires_at: string
      created_at: string
      revoked_at?: string
      scope?: string
      email?: string
      payload?: unknown
    }
    CreatedInvitation: {
      invitation: components['schemas']['InvitationMetadata']
      link?: string
    }
    InvitationPage: {
      items: components['schemas']['InvitationMetadata'][]
      next_cursor: string
    }
    InvitationPreview: {
      status:
        | 'open'
        | 'invalid'
        | 'expired'
        | 'revoked'
        | 'exhausted'
        | 'mismatch'
        | 'confirmation'
        | 'accepted'
      inviter?: string
      purpose?: string
    }
    Profile: {
      account_id: string
      email: string
      display_name: string | null
      first_name?: string | null
      last_name?: string | null
      picture_version: string | null
    }
    SignInProvider: {
      id: string
      display_name: string
      kind?: string
    }
    OfferedMethods: {
      password: boolean
      passkey: boolean
      signup_mode: 'open' | 'invitation_only' | 'closed'
      signup: boolean
      email_sign_in: boolean
      password_reset: boolean
      providers: components['schemas']['SignInProvider'][]
    }
    SessionPage: {
      items: components['schemas']['SessionInfo'][]
      next_cursor: string
    }
    SessionInfo: {
      created_at: string
      last_used_at: string
      expires_at: string
      current: boolean
    }
    LinkedIdentity: {
      account_url?: string
      provider: components['schemas']['SignInProvider'] | null
      issuer?: string
      subject: string
      email: string | null
      linked_at: string
      removable: boolean
    }
    AccountMethods: {
      password_set: boolean
      totp_enabled: boolean
      recovery_codes_remaining: number
      identities: {
        items: components['schemas']['LinkedIdentity'][]
        next_cursor: string
      }
    }
    APIKeyInput: {
      challenge?: components['schemas']['ChallengeValue']
      current_password?: string
      totp_code?: components['schemas']['AuthenticatorCode']
      recovery_code?: string
      name: string
      scope: string
      expires_at?: string
    }
    APIKey: {
      name: string
      scope: string
      expires_at?: string
      id: string
      created_at: string
      updated_at: string
      last_used_at?: string
    }
    APIKeys: {
      items: components['schemas']['APIKey'][]
      next_cursor: string
    }
    APIKeyGrant: {
      key: components['schemas']['APIKey']
      secret: string
    }
    ConfirmEmailInput: {
      token: string
    }
    RequestPasswordResetInput: {
      email: components['schemas']['Email']
    }
    ResetPasswordInput: {
      token: string
      newPassword: string
    }
    ReturnChallenge: {
      kind: 'login' | 'credential' | 'deletion'
      operation?: components['schemas']['CredentialOperation']
      challenge: components['schemas']['ChallengeValue']
      expires_at: string
    }
    ProviderLogin: {
      invited_signup?: components['schemas']['InvitedSignup']
      redirect?: boolean
      provider: string
    }
    ProviderChoice: {
      redirect?: boolean
      provider: string
    }
    Authorization: {
      attempt_id?: string
      authorization_url: string
    }
    CredentialID: string
    Passkey: {
      id: components['schemas']['CredentialID']
      created_at: string
    }
    Passkeys: {
      next_cursor: string
      items: components['schemas']['Passkey'][]
    }
    CreationOptions: {
      publicKey: {
        challenge: string
        rp: Record<string, never>
        user: Record<string, never>
        pubKeyCredParams: Record<string, never>[]
        authenticatorSelection: Record<string, never>
        attestation: string
      }
    }
    RequestOptions: {
      publicKey: {
        challenge: string
        rpId: string
        userVerification: string
      }
    }
    Assertion: {
      id: components['schemas']['CredentialID']
      rawId: components['schemas']['CredentialID']
      type: 'public-key'
      response: {
        clientDataJSON: string
        authenticatorData: string
        signature: string
        userHandle: string
      }
    }
    Attestation: {
      id: components['schemas']['CredentialID']
      rawId: components['schemas']['CredentialID']
      type: 'public-key'
      response: {
        clientDataJSON: string
        transports?: string[]
        attestationObject: string
      }
    }
    ChallengeValue: string
    AuthenticatorCode: string
    Confirmation: {
      totp_code: components['schemas']['AuthenticatorCode']
    }
    RecoveryCodes: {
      recovery_codes: string[]
    }
    Challenge: {
      challenge: components['schemas']['ChallengeValue']
      expires_at: string
    }
    Provisioning: {
      provisioning_uri: string
      expires_at: string
    }
    Completion: {
      challenge: components['schemas']['ChallengeValue']
      totp_code?: components['schemas']['AuthenticatorCode']
      recovery_code?: string
    }
    DeletionProof: {
      expected_email_confirmation_required?: boolean
      challenge?: components['schemas']['ChallengeValue']
      current_password?: string
      totp_code?: components['schemas']['AuthenticatorCode']
      recovery_code?: string
    } & (unknown | unknown)
    DeletionStatus: {
      email_confirmation_required: boolean
      pending: boolean
    }
    DeletionResult: {
      status: 'confirmation_pending' | 'accepted'
    }
    DeletionPreview: {
      email: string
      expires_at: string
    }
    CredentialOperation:
      | 'register_passkey'
      | 'remove_passkey'
      | 'link_oidc'
      | 'unlink_oidc'
      | 'change_password'
      | 'setup_totp'
      | 'disable_totp'
      | 'regenerate_codes'
      | 'create_api_key'
    CredentialIntent: {
      operation: components['schemas']['CredentialOperation']
    }
    CredentialProvider: {
      redirect?: boolean
      operation: components['schemas']['CredentialOperation']
      provider: string
    }
    LinkInput: {
      redirect?: boolean
      provider: string
      challenge?: components['schemas']['ChallengeValue']
      current_password?: string
      totp_code?: components['schemas']['AuthenticatorCode']
      recovery_code?: string
    }
    UnlinkInput: {
      provider: string
      issuer?: string
      subject: string
      challenge?: components['schemas']['ChallengeValue']
      current_password?: string
      totp_code?: components['schemas']['AuthenticatorCode']
      recovery_code?: string
    }
    CredentialProof: {
      challenge?: components['schemas']['ChallengeValue']
      current_password?: string
      totp_code?: components['schemas']['AuthenticatorCode']
      recovery_code?: string
    }
    Account: {
      id: string
      email: string
    }
    Email: string
    Registration: {
      invited_signup?: components['schemas']['InvitedSignup']
      email: components['schemas']['Email']
      password: string
    }
    Credentials: {
      email: components['schemas']['Email']
      password: string
    }
    Replacement: {
      challenge?: components['schemas']['ChallengeValue']
      current_password?: string
      totp_code?: components['schemas']['AuthenticatorCode']
      recovery_code?: string
      new_password: string
    }
    Problem: {
      status: number
      code:
        | 'invalid'
        | 'invalid_grant'
        | 'unauthorized'
        | 'forbidden'
        | 'fresh_authentication_required'
        | 'missing'
        | 'method'
        | 'conflict'
        | 'large'
        | 'media'
        | 'limited'
        | 'internal'
        | 'oidc_stale'
        | 'oidc_failed'
        | 'oidc_refused'
        | 'deletion_refused'
        | 'invitation_invalid'
        | 'invitation_expired'
        | 'invitation_revoked'
        | 'invitation_exhausted'
        | 'invitation_mismatch'
        | 'invitation_confirmation'
      detail: string
      reason?: string
    }
  }
  responses: {
    Error: {
      headers: {
        'Set-Cookie'?: string
        [name: string]: unknown
      }
      content: {
        'application/problem+json': components['schemas']['Problem']
      }
    }
  }
  parameters: {
    ProfileOrigin: string
    Origin: string
  }
  requestBodies: never
  headers: never
  pathItems: never
}
export type $defs = Record<string, never>
export interface operations {
  AuthorizeMobile: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['MobileAuthorization']
      }
    }
    responses: {
      200: {
        headers: {
          'Cache-Control'?: 'no-store'
          'Referrer-Policy'?: 'no-referrer'
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['MobileCallback']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  ExchangeMobileCode: {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['MobileExchange']
      }
    }
    responses: {
      200: {
        headers: {
          'Cache-Control'?: 'no-store'
          'Referrer-Policy'?: 'no-referrer'
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['MobilePair']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  RefreshMobileSession: {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['MobileRefresh']
      }
    }
    responses: {
      200: {
        headers: {
          'Cache-Control'?: 'no-store'
          'Referrer-Policy'?: 'no-referrer'
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['MobilePair']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  RevokeMobileSession: {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['MobileRefresh']
      }
    }
    responses: {
      204: {
        headers: {
          'Cache-Control'?: 'no-store'
          'Referrer-Policy'?: 'no-referrer'
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  ListInvitations: {
    parameters: {
      query?: {
        scope?: string
        status?: 'open' | 'used'
        limit?: number
        cursor?: string
      }
      header?: never
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['InvitationPage']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  CreateInvitation: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['InvitationInput']
      }
    }
    responses: {
      201: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['CreatedInvitation']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  RevokeInvitation: {
    parameters: {
      query?: {
        scope?: string
      }
      header: {
        Origin: components['parameters']['Origin']
      }
      path: {
        id: string
      }
      cookie?: never
    }
    requestBody?: never
    responses: {
      204: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  PreviewInvitation: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['InvitationProof']
      }
    }
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['InvitationPreview']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  RequestInvitationConfirmation: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['InvitationConfirmationInput']
      }
    }
    responses: {
      202: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  AcceptInvitation: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['InvitationProof']
      }
    }
    responses: {
      204: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  GetProfile: {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Profile']
        }
      }
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  SetDisplayName: {
    parameters: {
      query?: never
      header?: {
        Origin?: components['parameters']['ProfileOrigin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': {
          first_name?: string | null
          last_name?: string | null
          display_name?: string | null
        }
      }
    }
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Profile']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  PutPicture: {
    parameters: {
      query?: never
      header?: {
        Origin?: components['parameters']['ProfileOrigin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'image/jpeg': Blob
        'image/png': Blob
        'image/webp': Blob
      }
    }
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Profile']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  DeletePicture: {
    parameters: {
      query?: never
      header?: {
        Origin?: components['parameters']['ProfileOrigin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Profile']
        }
      }
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  GetPicture: {
    parameters: {
      query?: never
      header?: {
        'If-None-Match'?: string
      }
      path: {
        account_id: string
        picture_version: string
      }
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          'X-Content-Type-Options'?: string
          ETag?: string
          'Cache-Control'?: string
          Vary?: string
          [name: string]: unknown
        }
        content: {
          'image/jpeg': Blob
        }
      }
      304: {
        headers: {
          'X-Content-Type-Options'?: string
          ETag?: string
          'Cache-Control'?: string
          Vary?: string
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  SignInMethods: {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['OfferedMethods']
        }
      }
      500: components['responses']['Error']
    }
  }
  AccountSignInMethods: {
    parameters: {
      query?: {
        limit?: number
        cursor?: string
      }
      header?: never
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['AccountMethods']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  GetDeletion: {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['DeletionStatus']
        }
      }
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  DeleteAccount: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['DeletionProof']
      }
    }
    responses: {
      202: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['DeletionResult']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      409: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  WithdrawDeletion: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      204: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  PreviewDeletion: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['ConfirmEmailInput']
      }
    }
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['DeletionPreview']
        }
      }
      400: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  ConfirmDeletion: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['ConfirmEmailInput']
      }
    }
    responses: {
      202: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['DeletionResult']
        }
      }
      400: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      409: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  BeginDeletionPasskey: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['RequestOptions']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  FinishDeletionPasskey: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['Assertion']
      }
    }
    responses: {
      202: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Challenge']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  StartDeletionOIDC: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['ProviderChoice']
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Authorization']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  BeginCredentialPasskey: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['CredentialIntent']
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['RequestOptions']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  FinishCredentialPasskey: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['Assertion']
      }
    }
    responses: {
      202: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Challenge']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  StartCredentialOIDC: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['CredentialProvider']
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Authorization']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  RegenerateRecoveryCodes: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: {
      content: {
        'application/json': components['schemas']['CredentialProof']
      }
    }
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['RecoveryCodes']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  UnlinkOIDC: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['UnlinkInput']
      }
    }
    responses: {
      204: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  ListAPIKeys: {
    parameters: {
      query?: {
        limit?: number
        cursor?: string
      }
      header?: never
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['APIKeys']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  CreateAPIKey: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['APIKeyInput']
      }
    }
    responses: {
      201: {
        headers: {
          'Cache-Control'?: 'no-store'
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['APIKeyGrant']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      409: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  RevokeAPIKey: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path: {
        id: string
      }
      cookie?: never
    }
    requestBody?: never
    responses: {
      204: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  RequestEmailConfirmation: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      202: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  ConfirmEmail: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['ConfirmEmailInput']
      }
    }
    responses: {
      204: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  RequestEmailSignIn: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['EmailLoginInput']
      }
    }
    responses: {
      202: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  ConfirmEmailSignIn: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['ConfirmEmailInput']
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Account']
        }
      }
      202: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Challenge']
        }
      }
      400: components['responses']['Error']
      403: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  RequestPasswordReset: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['RequestPasswordResetInput']
      }
    }
    responses: {
      202: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  ResetPassword: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['ResetPasswordInput']
      }
    }
    responses: {
      204: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  Signup: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['Registration']
      }
    }
    responses: {
      201: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Account']
        }
      }
      400: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  listSessions: {
    parameters: {
      query?: {
        limit?: number
        cursor?: string
      }
      header?: never
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          'Cache-Control'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['SessionPage']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  Login: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['Credentials']
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Account']
        }
      }
      202: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Challenge']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  Current: {
    parameters: {
      query?: never
      header?: never
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Account']
        }
      }
      401: components['responses']['Error']
      403: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  Logout: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      204: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content?: never
      }
      401: components['responses']['Error']
      403: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  logoutAll: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      204: {
        headers: {
          'Cache-Control'?: string
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  logoutOthers: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      204: {
        headers: {
          'Cache-Control'?: string
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  ChangePassword: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['Replacement']
      }
    }
    responses: {
      204: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  CompleteLogin: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['Completion']
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Account']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  BeginTOTP: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: {
      content: {
        'application/json': components['schemas']['CredentialProof']
      }
    }
    responses: {
      201: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Provisioning']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  ConfirmTOTP: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['Confirmation']
      }
    }
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['RecoveryCodes']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  DisableTOTP: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: {
      content: {
        'application/json': components['schemas']['CredentialProof']
      }
    }
    responses: {
      204: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  BeginRegistration: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: {
      content: {
        'application/json': components['schemas']['CredentialProof']
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['CreationOptions']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  FinishRegistration: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['Attestation']
      }
    }
    responses: {
      201: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Passkey']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      409: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  BeginPasskeyLogin: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['RequestOptions']
        }
      }
      400: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  FinishPasskeyLogin: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['Assertion']
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Account']
        }
      }
      202: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Challenge']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  ListPasskeys: {
    parameters: {
      query?: {
        limit?: number
        cursor?: components['schemas']['CredentialID']
      }
      header?: never
      path?: never
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Passkeys']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  RemovePasskey: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path: {
        credentialId: components['schemas']['CredentialID']
      }
      cookie?: never
    }
    requestBody?: {
      content: {
        'application/json': components['schemas']['CredentialProof']
      }
    }
    responses: {
      204: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      404: components['responses']['Error']
      409: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  StartOIDC: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['ProviderLogin']
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Authorization']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  StartOIDCLink: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': components['schemas']['LinkInput']
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Authorization']
        }
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  takeOIDCResult: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path?: never
      cookie?: never
    }
    requestBody: {
      content: {
        'application/json': {
          attempt_id: string
        }
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Account']
        }
      }
      202: {
        headers: {
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['ReturnChallenge']
        }
      }
      204: {
        headers: {
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      409: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
      502: components['responses']['Error']
    }
  }
  OIDCCallback: {
    parameters: {
      query: {
        state: string
        code?: string
        error?: string
      }
      header?: never
      path: {
        provider: string
      }
      cookie?: never
    }
    requestBody?: never
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Account']
        }
      }
      202: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Challenge']
        }
      }
      204: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content?: never
      }
      303: {
        headers: {
          Location?: string
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
  AppleCallback: {
    parameters: {
      query?: never
      header: {
        Origin: components['parameters']['Origin']
      }
      path: {
        provider: string
      }
      cookie?: never
    }
    requestBody: {
      content: {
        'application/x-www-form-urlencoded': {
          state: string
          code?: string
          error?: string
        }
      }
    }
    responses: {
      200: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Account']
        }
      }
      202: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content: {
          'application/json': components['schemas']['Challenge']
        }
      }
      204: {
        headers: {
          'Set-Cookie'?: string
          [name: string]: unknown
        }
        content?: never
      }
      303: {
        headers: {
          Location?: string
          [name: string]: unknown
        }
        content?: never
      }
      400: components['responses']['Error']
      401: components['responses']['Error']
      403: components['responses']['Error']
      410: components['responses']['Error']
      413: components['responses']['Error']
      415: components['responses']['Error']
      429: components['responses']['Error']
      500: components['responses']['Error']
    }
  }
}
