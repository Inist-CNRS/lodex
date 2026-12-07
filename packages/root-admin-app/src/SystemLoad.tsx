import { useEffect, useState, type ReactElement } from 'react';
import { Box, Stack, Tooltip } from '@mui/material';
import MemoryIcon from '@mui/icons-material/Memory';
import DeveloperBoardIcon from '@mui/icons-material/DeveloperBoard';
import StorageIcon from '@mui/icons-material/Storage';
import { sizeConverter } from './rootAdminUtils';

type Load = { percent: number; title: string };

type MeterProps = Load & {
    icon: ReactElement;
    label: string;
    showPercent: boolean;
};

// the accent color, then orange above 60 %, red above 80 %
const getColor = (percent: number) => {
    if (percent > 80) {
        return 'error.main';
    }
    if (percent > 60) {
        return 'warning.main';
    }
    return 'primary.main';
};

const Meter = ({ icon, label, percent, title, showPercent }: MeterProps) => {
    const value = Math.round(percent);
    return (
        <Tooltip title={title}>
            <Stack
                direction="row"
                alignItems="center"
                gap={0.625}
                role="meter"
                aria-label={label}
                aria-valuenow={value}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuetext={title}
                tabIndex={0}
                sx={{
                    fontSize: 11.5,
                    color: 'text.secondary',
                    cursor: 'help',
                    '& > svg': { fontSize: 16 },
                }}
            >
                {icon}
                <Box
                    sx={{
                        width: { xs: 22, md: 42 },
                        height: 5,
                        borderRadius: 3,
                        backgroundColor: 'rgba(0, 0, 0, .08)',
                        overflow: 'hidden',
                    }}
                >
                    <Box
                        sx={{
                            width: `${Math.min(value, 100)}%`,
                            height: '100%',
                            backgroundColor: getColor(value),
                        }}
                    />
                </Box>
                {showPercent && (
                    <Box
                        component="span"
                        sx={{
                            fontVariantNumeric: 'tabular-nums',
                            color: 'text.primary',
                        }}
                    >
                        {value} %
                    </Box>
                )}
            </Stack>
        </Tooltip>
    );
};

const empty = { percent: 0, title: '' };

const SystemLoad = ({ showPercent = true }: { showPercent?: boolean }) => {
    const [cpu, setCpu] = useState<Load>(empty);
    const [memory, setMemory] = useState<Load>(empty);
    const [storage, setStorage] = useState<Load>(empty);

    // @TODO :  use socket.io
    const fetchSystemLoad = () => {
        fetch('/rootAdmin/system', {
            credentials: 'include',
        })
            .then((response) => response.json())
            .then((data) => {
                setCpu({
                    percent: data.load * 100,
                    title: `Processeur : utilisation ${Math.round(data.load * 100)} % - ${data.cpu} cœur${data.cpu === 1 ? '' : 's'}`,
                });

                const usedMem = data.totalmem - data.freemem;
                setMemory({
                    percent: (100 * usedMem) / data.totalmem,
                    title: `Mémoire : ${sizeConverter(usedMem)} / ${sizeConverter(data.totalmem)}`,
                });

                setStorage({
                    percent: (100 * data.database.use) / data.database.total,
                    title: `Stockage : ${sizeConverter(data.database.use)} / ${sizeConverter(data.database.total)}`,
                });
            });
    };

    // Fetch on load, then every 30 seconds
    useEffect(() => {
        fetchSystemLoad();
        const timer = setInterval(fetchSystemLoad, 30000);
        return () => clearInterval(timer);
    }, []);

    return (
        <Stack
            direction="row"
            alignItems="center"
            gap={{ xs: 1, md: 1.5 }}
            aria-label="Charge du serveur"
            role="group"
        >
            <Meter
                icon={<MemoryIcon />}
                label="Processeur"
                showPercent={showPercent}
                {...cpu}
            />
            <Meter
                icon={<DeveloperBoardIcon />}
                label="Mémoire"
                showPercent={showPercent}
                {...memory}
            />
            <Meter
                icon={<StorageIcon />}
                label="Stockage"
                showPercent={showPercent}
                {...storage}
            />
        </Stack>
    );
};

export default SystemLoad;
