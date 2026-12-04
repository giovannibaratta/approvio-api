import {
  validateSsoProviderCreate,
  validateSsoProviderId,
  validateSsoProviderListParams,
  validateSsoProviderUpdate
} from "../../src/validators/sso-provider.validators"

describe("SSO provider request validators", () => {
  const input = {
    displayName: "Company SSO",
    issuerUrl: "https://id.example.com",
    redirectUri: "http://localhost:3000/auth/web/callback",
    clientId: "test-client",
    clientSecret: "test-secret"
  }

  it("accepts a create request with a local callback and no client-supplied ID", () => {
    expect(validateSsoProviderCreate(input)).toBeRightOf(input)
  })

  it.each([
    [{id: "company"}, "unexpected_field"],
    [{issuerUrl: "http://id.example.com"}, "invalid_issuer_url"],
    [{redirectUri: "http://app.example.com/callback"}, "invalid_redirect_uri"],
    [{clientSecret: " "}, "invalid_client_secret"]
  ] as const)("rejects an invalid create field %#", (patch, error) => {
    expect(validateSsoProviderCreate({...input, ...patch})).toBeLeftOf(error)
  })

  it("accepts a partial update without replacing the secret", () => {
    expect(validateSsoProviderUpdate({displayName: "  Renamed  "})).toBeRightOf({displayName: "Renamed"})
  })

  it("rejects empty updates and changes to immutable fields", () => {
    expect(validateSsoProviderUpdate({})).toBeLeftOf("empty_update")
    expect(validateSsoProviderUpdate({issuerUrl: input.issuerUrl})).toBeLeftOf("unexpected_field")
  })

  it("validates the provider path parameter", () => {
    expect(validateSsoProviderId("company-okta")).toBeRightOf("company-okta")
    expect(validateSsoProviderId("Company Okta")).toBeLeftOf("invalid_provider_id")
  })

  it("validates and defaults list pagination", () => {
    expect(validateSsoProviderListParams({})).toBeRightOf({page: 1, limit: 20})
    expect(validateSsoProviderListParams({page: "2", limit: "100"})).toBeRightOf({page: 2, limit: 100})
    expect(validateSsoProviderListParams({page: "1.5"})).toBeLeftOf("invalid_page")
    expect(validateSsoProviderListParams({limit: 101})).toBeLeftOf("invalid_limit")
  })
})
