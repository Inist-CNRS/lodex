import { useState } from 'react';
import { useSelector } from 'react-redux';
import { IconButton, Menu, MenuItem, Tooltip } from '@mui/material';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';

import { GraphAction } from '../../../../public-app/src/graph/GraphAction';
import { getExporters } from '../../../../public-app/src/export';
import { isLocalRoutineSource } from '../../formatDataRequest';
import { useTranslate } from '../../../i18n/I18NContext';
import { useExportResourcesList } from './useExportResourcesList';
import type { Resource, ResourcesField, SourceResource } from './types';

type Exporter = { exportID: string; label: string; type?: string };

type ResourcesExportMenuProps = {
    field?: ResourcesField;
    resource?: SourceResource;
    data: Resource[];
    total?: number;
    allowToLoadMore?: boolean;
};

type ExportMenuProps = Omit<ResourcesExportMenuProps, 'field'> & {
    field: ResourcesField & { name: string };
    exporters: Exporter[];
};

const ExportMenu = ({
    field,
    resource,
    data,
    total,
    allowToLoadMore,
    exporters,
}: ExportMenuProps) => {
    const { translate } = useTranslate();
    const { exportList, isExporting } = useExportResourcesList({
        field,
        resource,
        data,
        // a routine without a total: what was received
        total: total ?? data.length,
        allowToLoadMore,
    });
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

    const title = translate('resources_export_menu_title');

    return (
        <GraphAction>
            <IconButton
                size="small"
                aria-label={title}
                onClick={(event) => setAnchorEl(event.currentTarget)}
            >
                <MoreHorizIcon />
            </IconButton>
            <Menu
                anchorEl={anchorEl}
                open={!!anchorEl}
                onClose={() => setAnchorEl(null)}
            >
                <h3 style={{ padding: '0px 16px', margin: '0px' }}>{title}</h3>
                {exporters.map(({ exportID, label }) => (
                    <Tooltip
                        key={exportID}
                        title={translate(
                            `${String(exportID).toLowerCase()}-tooltip`,
                        )}
                        arrow
                        placement="right"
                    >
                        <span style={{ display: 'block' }}>
                            <MenuItem
                                disabled={isExporting}
                                onClick={() => {
                                    setAnchorEl(null);
                                    exportList(exportID);
                                }}
                            >
                                {translate(label)}
                            </MenuItem>
                        </span>
                    </Tooltip>
                ))}
            </Menu>
        </GraphAction>
    );
};

// Shows the menu only when the list can be exported, so that the hidden menus
// run no export hook.
export const ResourcesExportMenu = ({
    field,
    ...props
}: ResourcesExportMenuProps) => {
    // The admin preview has no export state.
    const exportState = useSelector(
        (state: { export?: { exporters: Exporter[] } }) => state.export,
    );
    const exporters: Exporter[] = exportState ? getExporters(exportState) : [];
    const name = field?.name;

    if (
        !name ||
        !props.data.length ||
        !exporters.length ||
        !isLocalRoutineSource(props.resource?.[name], window.location.origin)
    ) {
        return null;
    }

    return (
        <ExportMenu
            {...props}
            field={{ ...field, name }}
            exporters={exporters}
        />
    );
};
