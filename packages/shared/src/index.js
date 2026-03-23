"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HEADER_BUSINESS_ID = exports.MembershipStatus = exports.BusinessMembershipRole = void 0;
var BusinessMembershipRole;
(function (BusinessMembershipRole) {
    BusinessMembershipRole["OWNER"] = "OWNER";
    BusinessMembershipRole["MANAGER"] = "MANAGER";
    BusinessMembershipRole["STAFF"] = "STAFF";
})(BusinessMembershipRole || (exports.BusinessMembershipRole = BusinessMembershipRole = {}));
var MembershipStatus;
(function (MembershipStatus) {
    MembershipStatus["ACTIVE"] = "ACTIVE";
    MembershipStatus["INVITED"] = "INVITED";
    MembershipStatus["SUSPENDED"] = "SUSPENDED";
})(MembershipStatus || (exports.MembershipStatus = MembershipStatus = {}));
exports.HEADER_BUSINESS_ID = "x-business-id";
//# sourceMappingURL=index.js.map