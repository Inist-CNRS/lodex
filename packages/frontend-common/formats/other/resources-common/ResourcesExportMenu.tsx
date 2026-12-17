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

// The tooltip of a format in this menu says which fields of the listed
// resources it holds. Keep it in step with the exporters that run
// [LodexInjectResourcesExport] (packages/workers/src/exporters): the tooltips
// promise the export columns. The other formats keep the page export tooltip.
const RESOURCES_TOOLTIP_BY_FORMAT: Record<string, string> = {
    csv: 'resources_export_visible_fields_tooltip',
    tsv: 'resources_export_visible_fields_tooltip',
    'csv-full': 'resources_export_all_fields_tooltip',
    'tsv-full': 'resources_export_all_fields_tooltip',
    json: 'resources_export_json_tooltip',
};

export const getResourcesExportTooltipKey = (exportID: string): string => {
    const id = exportID.toLowerCase();
    return RESOURCES_TOOLTIP_BY_FORMAT[id] ?? `${id}-tooltip`;
};

type ResourcesExportMenuProps = {
    field?: ResourcesField;
    resource?: SourceResource;
    data: Resource[];
    total?: number;
    allowToLoadMore?: boolean;
    maxResources?: unknown;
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
    maxResources,
    exporters,
}: ExportMenuProps) => {
    const { translate } = useTranslate();
    const { exportList, isExporting } = useExportResourcesList({
        field,
        resource,
        data,
        total,
        allowToLoadMore,
        maxResources,
    });
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

    const title = translate('resources_export_menu_title');

    return (
        <GraphAction placement="title">
            <Tooltip title={translate('resources_export_button_tooltip')}>
                {/* Same look as the "…" button of the charts (vega-embed) */}
                {/* Same size as the settings and annotation buttons beside it */}
                {/* the Tooltip gives the accessible name */}
                <IconButton
                    onClick={(event) => setAnchorEl(event.currentTarget)}
                >
                    <MoreHorizIcon
                        sx={{
                            fontSize: '1.2rem',
                            padding: '1px',
                            boxSizing: 'border-box',
                            color: 'var(--text-main)',
                            backgroundColor: 'var(--background-paper)',
                            border: '1px solid #aaa',
                            borderRadius: '50%',
                            boxShadow: '1px 1px 3px rgba(0, 0, 0, 0.1)',
                        }}
                    />
                </IconButton>
            </Tooltip>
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
                            getResourcesExportTooltipKey(exportID),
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
