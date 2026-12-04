import {Either, left, right} from "fp-ts/Either"
import {isObject} from "../utils/validation.utils"
import type {OperatorBootstrapRequest} from "../../generated/openapi-internal/model/models"

const providerFields = ["issuerUrl", "redirectUri", "clientId", "clientSecret", "groupsClaim"]

export function validateOperatorBootstrapRequest(
  value: unknown
): Either<"invalid_bootstrap_request", OperatorBootstrapRequest> {
  if (!isObject(value) || Object.keys(value).some(key => key !== "auth")) return left("invalid_bootstrap_request")

  const {auth} = value
  if (
    !isObject(auth) ||
    auth.type !== "externalSSO" ||
    Object.keys(auth).some(key => key !== "type" && key !== "oidcProvider" && key !== "superadminGroups")
  )
    return left("invalid_bootstrap_request")

  const {oidcProvider, superadminGroups} = auth
  if (
    !isObject(oidcProvider) ||
    Object.keys(oidcProvider).some(key => !providerFields.includes(key)) ||
    !Array.isArray(superadminGroups) ||
    superadminGroups.length < 1 ||
    superadminGroups.length > 5 ||
    !superadminGroups.every(isGroupId) ||
    new Set(superadminGroups).size !== superadminGroups.length
  )
    return left("invalid_bootstrap_request")

  const {issuerUrl, redirectUri, clientId, clientSecret, groupsClaim = "groups"} = oidcProvider
  if (
    !isHttpsUrl(issuerUrl, false) ||
    !isHttpsUrl(redirectUri, true) ||
    !isBoundedString(clientId, 255) ||
    !isBoundedString(clientSecret, 8192) ||
    !isGroupId(groupsClaim) ||
    ["iss", "sub", "email", "aud"].includes(groupsClaim)
  )
    return left("invalid_bootstrap_request")

  return right({
    auth: {
      type: "externalSSO",
      oidcProvider: {issuerUrl, redirectUri, clientId, clientSecret, groupsClaim},
      superadminGroups
    }
  })
}

function isBoundedString(value: unknown, maximum: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maximum
}

function isGroupId(value: unknown): value is string {
  return isBoundedString(value, 255) && value === value.trim()
}

function isHttpsUrl(value: unknown, allowQuery: boolean): value is string {
  if (!isBoundedString(value, 2048) || value !== value.trim() || !URL.canParse(value)) return false
  // canParse and the constructor use the same parser for this string.
  const url = new URL(value)
  return url.protocol === "https:" && !url.username && !url.password && !url.hash && (allowQuery || !url.search)
}
