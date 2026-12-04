import {validateOperatorBootstrapRequest} from "../../src/validators/operator-bootstrap.validators"

describe("Operator bootstrap request validation", () => {
  const oidcProvider = {
    issuerUrl: "https://id.example.com",
    redirectUri: "https://api.example.com/internal/callback",
    clientId: "test-client",
    clientSecret: "test-secret"
  }

  it("defaults the group claim and preserves exact group IDs", () => {
    const superadminGroups = ["Superadmins", "operators"]
    expect(validateOperatorBootstrapRequest({auth: {type: "externalSSO", oidcProvider, superadminGroups}})).toBeRightOf(
      {
        auth: {type: "externalSSO", oidcProvider: {...oidcProvider, groupsClaim: "groups"}, superadminGroups}
      }
    )
  })

  it.each([[], ["operators", "operators"], [" operators "], [""], ["a", "b", "c", "d", "e", "f"]])(
    "rejects invalid group mappings %#",
    (...groups) => {
      expect(
        validateOperatorBootstrapRequest({auth: {type: "externalSSO", oidcProvider, superadminGroups: groups}})
      ).toBeLeftOf("invalid_bootstrap_request")
    }
  )

  it("rejects a provider without HTTPS and a caller-supplied role", () => {
    expect(
      validateOperatorBootstrapRequest({
        auth: {
          type: "externalSSO",
          oidcProvider: {...oidcProvider, issuerUrl: "http://id.example.com"},
          superadminGroups: ["operators"]
        }
      })
    ).toBeLeftOf("invalid_bootstrap_request")
    expect(
      validateOperatorBootstrapRequest({
        oidcProvider,
        identityMapping: {superadminGroups: ["operators"]},
        role: "superadmin"
      })
    ).toBeLeftOf("invalid_bootstrap_request")
  })
  it("requires the externalSSO auth type", () => {
    const superadminGroups = ["operators"]
    expect(validateOperatorBootstrapRequest({auth: {oidcProvider, superadminGroups}})).toBeLeftOf(
      "invalid_bootstrap_request"
    )
    expect(validateOperatorBootstrapRequest({auth: {type: "other", oidcProvider, superadminGroups}})).toBeLeftOf(
      "invalid_bootstrap_request"
    )
  })
})
