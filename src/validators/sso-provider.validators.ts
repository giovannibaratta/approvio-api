import {Either, left, right} from "fp-ts/Either"
import type {SsoProviderCreate, SsoProviderUpdate} from "../../generated/openapi-internal/model/models"
import {isObject} from "../utils/validation.utils"

type ProviderFieldsError = "unexpected_field" | "invalid_display_name" | "invalid_client_id" | "invalid_client_secret"

export type SsoProviderCreateValidationError =
  | "malformed_object"
  | "invalid_issuer_url"
  | "invalid_redirect_uri"
  | ProviderFieldsError

export type SsoProviderUpdateValidationError = "malformed_object" | "empty_update" | ProviderFieldsError

export interface SsoProviderListParams {
  page: number
  limit: number
}

const updateFields = ["displayName", "clientId", "clientSecret"]
const createFields = [...updateFields, "issuerUrl", "redirectUri"]

export function validateSsoProviderId(value: unknown): Either<"invalid_provider_id", string> {
  return typeof value === "string" && /^[a-z0-9][a-z0-9_-]{0,62}$/.test(value)
    ? right(value)
    : left("invalid_provider_id")
}

export function validateSsoProviderCreate(value: unknown): Either<SsoProviderCreateValidationError, SsoProviderCreate> {
  if (!isObject(value) || Array.isArray(value)) return left("malformed_object")
  if (Object.keys(value).some(key => !createFields.includes(key))) return left("unexpected_field")

  const {issuerUrl, redirectUri, displayName, clientId, clientSecret} = value
  if (!isProviderUrl(issuerUrl)) return left("invalid_issuer_url")
  if (!isProviderUrl(redirectUri, true)) return left("invalid_redirect_uri")
  if (!isBoundedString(displayName, 255)) return left("invalid_display_name")
  if (!isBoundedString(clientId, 255)) return left("invalid_client_id")
  if (!isBoundedString(clientSecret, 8192)) return left("invalid_client_secret")

  return right({issuerUrl, redirectUri, displayName: displayName.trim(), clientId, clientSecret})
}

export function validateSsoProviderUpdate(value: unknown): Either<SsoProviderUpdateValidationError, SsoProviderUpdate> {
  if (!isObject(value) || Array.isArray(value)) return left("malformed_object")
  const keys = Object.keys(value)
  if (keys.length === 0) return left("empty_update")
  if (keys.some(key => !updateFields.includes(key))) return left("unexpected_field")

  const update: SsoProviderUpdate = {}
  if (Object.hasOwn(value, "displayName")) {
    if (!isBoundedString(value.displayName, 255)) return left("invalid_display_name")
    update.displayName = value.displayName.trim()
  }
  if (Object.hasOwn(value, "clientId")) {
    if (!isBoundedString(value.clientId, 255)) return left("invalid_client_id")
    update.clientId = value.clientId
  }
  if (Object.hasOwn(value, "clientSecret")) {
    if (!isBoundedString(value.clientSecret, 8192)) return left("invalid_client_secret")
    update.clientSecret = value.clientSecret
  }
  return right(update)
}

export function validateSsoProviderListParams(
  value: unknown
): Either<"malformed_object" | "invalid_page" | "invalid_limit", SsoProviderListParams> {
  if (!isObject(value) || Array.isArray(value)) return left("malformed_object")

  const page = parsePositiveInteger(value.page === undefined ? 1 : value.page)
  if (page === undefined) return left("invalid_page")
  const limit = parsePositiveInteger(value.limit === undefined ? 20 : value.limit)
  if (limit === undefined || limit > 100) return left("invalid_limit")

  return right({page, limit})
}

function isBoundedString(value: unknown, maximum: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maximum
}

function isProviderUrl(value: unknown, allowLocalCallback = false): value is string {
  if (typeof value !== "string" || !URL.canParse(value)) return false
  const url = new URL(value)
  if (url.username || url.password || url.hash) return false
  return (
    url.protocol === "https:" ||
    (allowLocalCallback && url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
  )
}

function parsePositiveInteger(value: unknown): number | undefined {
  const number = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value
  return typeof number === "number" && Number.isSafeInteger(number) && number >= 1 ? number : undefined
}
