import {DocumentNode} from 'graphql';
import {createUser, deleteUser as deleteUserByName, addUserToGroup} from '@jahia/cypress';

/**
 * D2-Cypress: the documented "root is always skipped" guarantee is narrower than the actual
 * protection rule in UsersHandler.isProtectedAccount(), which also protects any member of the
 * server-level `administrators` group - not just the literal `root` account. The existing
 * `01-bulkCreateUsers-API.cy.ts` only ever exercises the literal-root case
 * ("never overwrites the root user even when overwrite is true"); this mirrors that test for a
 * renamed/different `administrators`-group member, closing the gap the pipeline flagged.
 */
describe('Bulk Create Users — broader administrators-group protection (D2)', () => {
    const importUsers: DocumentNode = require('graphql-tag/loader!../fixtures/graphql/mutation/importUsers.graphql');
    const userGroupMembership: DocumentNode = require('graphql-tag/loader!../fixtures/graphql/query/userGroupMembership.graphql');

    const SECOND_ADMIN_USER = 'bcuSecondAdmin';
    const PASSWORD = 'BcuSecondAdmin9Pwd';
    const REQUIRED_COLUMNS = ['j:firstName', 'j:lastName'];
    const OPS_TEAM = 'bcuOpsTeam';
    const NEW_USER = 'bcu-test-user1';

    before(() => {
        cy.login();
        createUser(SECOND_ADMIN_USER, PASSWORD);
        // Server-level administrators GROUP membership (not a role grant) - this is exactly the
        // membership isProtectedAccount() checks via groupManagerService.lookupGroup(null,
        // "administrators", session).isMember(user), independent of the literal username "root".
        addUserToGroup(SECOND_ADMIN_USER, 'administrators');
        cy.executeGroovy('groovy/nestGroupInAdministrators.groovy', {GROUP_NAME: OPS_TEAM});
    });

    after(() => {
        cy.login();
        deleteUserByName(SECOND_ADMIN_USER);
        cy.executeGroovy('groovy/deleteAllTestUsers.groovy');
        cy.executeGroovy('groovy/removeNestedGroup.groovy', {GROUP_NAME: OPS_TEAM});
    });

    it('never overwrites a non-root member of the administrators group even when overwrite is true', () => {
        const csv = `j:nodename,j:password,j:firstName,j:lastName\n${SECOND_ADMIN_USER},TestPass1234!,Hacked,Admin`;
        cy.apollo({
            mutation: importUsers,
            variables: {csvContent: csv, separator: ',', selectedColumns: REQUIRED_COLUMNS, overwrite: true}
        })
            .its('data.bulkCreateUsers.importUsers')
            .should(result => {
                expect(result.updatedCount).to.eq(0);
                expect(result.skippedCount).to.eq(1);
            });
    });

    it('keeps a new account outside the administrators group when its team sits inside that group', () => {
        const csv = `j:nodename,j:password,j:firstName,j:lastName,groups\n${NEW_USER},TestPass1234!,Jane,Doe,[${OPS_TEAM}]`;
        cy.apollo({
            mutation: importUsers,
            variables: {csvContent: csv, separator: ',', selectedColumns: REQUIRED_COLUMNS}
        })
            .its('data.bulkCreateUsers.importUsers')
            .should(result => {
                expect(result.createdCount).to.eq(1);
            });

        cy.apollo({query: userGroupMembership, variables: {username: NEW_USER, groupName: OPS_TEAM}})
            .its('data.admin.userAdmin.user.isMember')
            .should('be.false');
        cy.apollo({query: userGroupMembership, variables: {username: NEW_USER, groupName: 'administrators'}})
            .its('data.admin.userAdmin.user.isMember')
            .should('be.false');
    });
});
