import Container from "@mui/material/Container";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Link from "@mui/material/Link";
import WorkIcon from "@mui/icons-material/Work";
import { glassSx, glassHoverSx } from "../styles/glass";
import { SITE_CONTAINER_MAX_WIDTH, SITE_CONTAINER_PX } from "../styles/containerLayout";
import { TreeItem, TreeTrunk, useTreeAnimation } from "./Common/VerticalTree";

const experiences = [
  {
    company: "Ahead",
    url: "https://www.ahead.com/",
    position: "Technical Consultant",
    duration: "May 2025 - Present",
    description: "Contributed to full-stack development for enterprise applications in the US pharmacy and financial services domains, delivering scalable, high-quality solutions. Improved development velocity and code quality by adopting AI-powered coding tools.",
  },
  {
    company: "Nagarro",
    url: "https://www.nagarro.com/",
    position: "Associate Staff Engineer",
    duration: "Jan 2022 - May 2025",
    description: "Built and maintained microservices in the non-profit domain, modernized SOAP APIs to REST, and handled testing, documentation, and cloud monitoring. Actively contributed to client discussions and agile planning.",
  },
  {
    company: "Accolite Digital",
    url: "https://www.bounteous.com/",
    position: "Senior Software Engineer",
    duration: "Nov 2020 - Jan 2022",
    description: "Developed a greenfield solution for the energy sector and led CDF generation for remote meters. Mentored team members and ensured high test coverage using Xunit.",
  },
  {
    company: "Fareportal",
    url: "https://www.fareportal.com/",
    position: "Software Engineer",
    duration: "Jan 2019 - Nov 2020",
    description: "Worked on scalable web APIs and data handling for a global travel platform. Migrated services to .NET Core and maintained quality with NUnit and Sonar in an Agile setup.",
  },
];

const Experience = () => {
  const { visible, treeVisible, setItemRef } = useTreeAnimation(experiences.length);

  return (
    <Box
      component="section"
      id="experience"
      sx={{ py: 10, minHeight: '100vh' }}
    >
      <Container maxWidth={SITE_CONTAINER_MAX_WIDTH} sx={{ px: SITE_CONTAINER_PX }}>
        <Typography
          variant="h3"
          align="center"
          gutterBottom
          sx={{ fontWeight: 'bold', fontFamily: 'monospace', color: 'text.primary' }}
        >
          Experience
        </Typography>

        <Box sx={{ mt: 6, position: 'relative' }}>
          <TreeTrunk treeVisible={treeVisible} />

          {experiences.map((exp, idx) => (
            <TreeItem
              key={exp.company}
              index={idx}
              visible={visible[idx]}
              duration={exp.duration}
              isCurrent={idx === 0}
              itemRef={setItemRef(idx)}
            >
              <Card
                elevation={3}
                sx={(theme) => ({
                  ...glassSx(theme),
                  width: 'auto',
                  borderRadius: 4,
                  transition: 'all 0.3s ease-in-out',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: 4,
                    ...glassHoverSx(theme),
                  },
                })}
              >
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <WorkIcon color="primary" sx={{ mr: 1 }} />
                    <Typography
                      variant="h6"
                      component="div"
                      sx={{ fontWeight: 'medium', fontFamily: 'monospace' }}
                    >
                      {exp.position}
                    </Typography>
                  </Box>
                  <Typography variant="body1" sx={{ mb: 0.5 }}>
                    <Link
                      href={exp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      color="primary"
                      underline="hover"
                      sx={{ fontWeight: 'medium' }}
                    >
                      {exp.company}
                    </Link>
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.primary"
                    sx={{ whiteSpace: "pre-line", fontFamily: 'monospace' }}
                  >
                    {exp.description}
                  </Typography>
                </CardContent>
              </Card>
            </TreeItem>
          ))}
        </Box>
      </Container>
    </Box>
  );
};

export default Experience;
