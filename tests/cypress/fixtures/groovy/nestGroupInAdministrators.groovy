import org.jahia.services.content.JCRCallback
import org.jahia.services.content.JCRSessionWrapper
import org.jahia.services.content.JCRTemplate
import org.jahia.services.usermanager.JahiaGroupManagerService
import javax.jcr.RepositoryException

/*
 * Test fixture: creates the server group GROUP_NAME (if missing) and makes it a member of the
 * server "administrators" group.
 */
JCRTemplate.getInstance().doExecuteWithSystemSession(new JCRCallback() {
    @Override
    Object doInJCR(JCRSessionWrapper session) throws RepositoryException {
        JahiaGroupManagerService groupManagerService = JahiaGroupManagerService.getInstance()
        def team = groupManagerService.lookupGroup(null, 'GROUP_NAME', session)
        if (team == null) {
            team = groupManagerService.createGroup(null, 'GROUP_NAME', new Properties(), false, session)
        }
        def administrators = groupManagerService.lookupGroup(null, 'administrators', session)
        if (!administrators.isMember(team)) {
            administrators.addMember(team)
        }
        session.save()
        return null
    }
})
