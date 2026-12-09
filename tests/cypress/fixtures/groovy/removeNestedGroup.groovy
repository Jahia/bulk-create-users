import org.jahia.services.content.JCRCallback
import org.jahia.services.content.JCRSessionWrapper
import org.jahia.services.content.JCRTemplate
import org.jahia.services.usermanager.JahiaGroupManagerService
import javax.jcr.RepositoryException

/*
 * Test cleanup: removes the server group GROUP_NAME from the "administrators" group, then deletes it.
 */
JCRTemplate.getInstance().doExecuteWithSystemSession(new JCRCallback() {
    @Override
    Object doInJCR(JCRSessionWrapper session) throws RepositoryException {
        JahiaGroupManagerService groupManagerService = JahiaGroupManagerService.getInstance()
        def team = groupManagerService.lookupGroup(null, 'GROUP_NAME', session)
        if (team != null) {
            def administrators = groupManagerService.lookupGroup(null, 'administrators', session)
            administrators.removeMember(team)
            session.save()
            groupManagerService.deleteGroup(team.getPath(), session)
            session.save()
        }
        return null
    }
})
