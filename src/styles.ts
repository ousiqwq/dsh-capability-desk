export const css = `
.wc-page{box-sizing:border-box;width:100%;min-width:0;color:var(--dsw-alias-label-primary);display:flex;flex-direction:column;gap:14px;padding:6px 0;font-size:13px;line-height:1.6}
.wc-page *{box-sizing:border-box}.wc-page h2{font-size:18px;margin:0}.wc-page p{margin:0}.wc-muted{color:var(--dsw-alias-label-secondary);font-size:12px;overflow-wrap:anywhere}
.wc-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;min-width:0}.wc-row>.wc-grow{flex:1;min-width:0}
.wc-scope-controls,.wc-language-controls{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end}
.wc-field,.wc-scope-field{display:flex;flex-direction:column;gap:6px;min-width:0}.wc-input{width:100%;min-width:0}.wc-language-input{box-sizing:border-box;height:36px}.wc-language-input input{min-width:0;box-sizing:border-box}
.wc-scope-menu{width:100%;min-width:0}
.wc-page :is(.wc-scope-trigger,.wc-rule-trigger){width:100%;min-width:0;justify-content:space-between;gap:8px;text-align:left}
.wc-scope-name,.wc-rule-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
:is(.wc-scope-trigger,.wc-rule-trigger)>svg{flex:none}
.wc-scope-option{display:flex;flex-direction:column;gap:3px;min-width:0;max-width:100%}.wc-scope-path{color:var(--dsw-alias-label-caption);font-size:11px;line-height:15px;font-weight:400;white-space:normal;overflow-wrap:anywhere}.wc-scope-option>span{white-space:normal;overflow-wrap:anywhere}
.wc-card{border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);padding:13px;display:flex;flex-direction:column;gap:9px;min-width:0}
.wc-name{font-size:14px;font-weight:600;overflow-wrap:anywhere;min-width:0;flex:1}.wc-badge{font-size:11px;border-radius:var(--dsw-radius-md);padding:2px 8px;background:var(--dsw-alias-interactive-bg-hover);white-space:nowrap}.wc-on,.wc-success{color:var(--dsw-alias-state-success-primary)}.wc-off{color:var(--dsw-alias-label-secondary)}
.wc-error{color:var(--dsw-alias-state-error-primary);white-space:pre-wrap;overflow-wrap:anywhere}.wc-success,.wc-description{font-size:12px}.wc-description{overflow-wrap:anywhere}.wc-source{font-size:11px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.wc-translated{white-space:pre-wrap;overflow-wrap:anywhere}.wc-translated-title{font-size:13px;font-weight:500;color:var(--dsw-alias-label-secondary)}.wc-tools{display:flex;flex-direction:column;gap:10px}.wc-tool{display:flex;flex-direction:column;gap:7px;border-top:1px solid var(--dsw-alias-border-l2);padding-top:9px;min-width:0}.wc-progress{font-size:12px;color:var(--dsw-alias-state-business-primary);overflow-wrap:anywhere}
.wc-item-footer{display:flex;align-items:start;justify-content:flex-end;gap:8px;min-width:0}.wc-item-path{flex:1;min-width:0}.wc-item-path p{margin-top:4px}.wc-translation-actions{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex:none;min-width:0}.wc-translation-actions button{flex:none}
.wc-entry-heading{display:flex;flex:1;min-width:0;flex-direction:column;gap:2px}.wc-source-hint{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-caption);font-size:11px;font-weight:400;line-height:1.4}
.wc-translation-actions :is(.wc-translate-icon,.wc-clear-translation-icon){width:28px;padding:0}
.wc-workspace-add{display:flex;flex-direction:column;gap:6px;min-width:0}
.wc-list{display:flex;flex-direction:column;gap:10px}.wc-rule{width:124px;flex:none;min-width:0}.wc-count{font-size:12px}.wc-page details summary{cursor:pointer}
.wc-toggle{display:flex;align-items:center;gap:8px;min-width:0}.wc-toggle>button{flex:none}.wc-toggle>span{min-width:0;overflow-wrap:anywhere}
@container(max-width:420px){.wc-rule{width:100%}.wc-card{padding:11px}}
.wc-page{container-type:inline-size}
.wc-section,.wc-preferences section{display:flex;flex-direction:column;gap:12px;min-width:0}
.wc-settings-link,.wc-library-bar,.wc-flat-head,.wc-dialog-actions{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wc-library-bar{flex-wrap:wrap}.wc-preferences h3{font-size:14px;margin:0}.wc-preferences section{gap:6px}
.wc-preferences .wc-toggle{justify-content:space-between}.wc-preferences .wc-toggle>button{order:1}.wc-defaults>.wc-toggle+.wc-toggle{padding-top:9px;border-top:1px solid var(--dsw-alias-border-l2)}
.wc-translation-picker{padding-top:8px;align-items:end}
.wc-modes{display:inline-flex;gap:2px;background:var(--dsw-alias-interactive-bg-hover);padding:2px;border-radius:var(--dsw-radius-md)}.wc-modes button[aria-pressed=true]{background:var(--dsw-alias-bg-layer-2);box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l2)}
.wc-library-list{min-height:54px;min-width:0;padding-bottom:8px}.wc-branch+.wc-branch{margin-top:3px}.wc-library-row{display:flex;align-items:center;min-width:0;gap:5px;padding:2px 4px;border-radius:var(--dsw-radius-md)}
.wc-library-row:hover,.wc-library-row:focus-within{background:var(--dsw-alias-interactive-bg-hover)}.wc-lead{flex:1;min-width:0;display:flex;align-items:center;gap:7px;background:none;border:0;color:inherit;font:inherit;text-align:start;cursor:pointer;padding:5px 0}
.wc-lead>svg,.wc-chevron{flex:none;color:var(--dsw-alias-label-secondary)}.wc-chevron{display:inline-flex;transform:rotate(-90deg)}.wc-chevron[data-open=true]{transform:none}
.wc-lead-text{display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere;line-height:1.45}.wc-lead-text small:not(.wc-source-hint),.wc-flat-head{font-size:12px;color:var(--dsw-alias-label-secondary)}.wc-library-row[data-node^="folder:"] .wc-lead-text>span{font-weight:600}
.wc-children{margin-inline-start:10px;padding-inline-start:10px;border-inline-start:1px solid var(--dsw-alias-border-l2)}.wc-children:empty{display:none}.wc-branch>.wc-card{margin:4px 0 8px 16px}
.wc-more{flex:none}.wc-flat+.wc-flat{margin-top:12px}.wc-flat-head{padding:0 4px}
.wc-library-list [data-drop=before]{box-shadow:inset 0 2px var(--dsw-alias-state-business-primary)}.wc-library-list [data-drop=after]{box-shadow:inset 0 -2px var(--dsw-alias-state-business-primary)}
.wc-page [data-drop=inside]{outline:1px dashed var(--dsw-alias-state-business-primary);outline-offset:-1px}
.wc-folder-menu,.wc-folder-dialog{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2,Canvas);border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);font:inherit}
.wc-folder-menu{position:fixed;inset:auto;margin:0;padding:4px;box-shadow:0 6px 24px #0003}.wc-folder-menu:popover-open{display:grid}.wc-folder-menu button{justify-content:flex-start}
.wc-folder-dialog{margin:auto;width:min(360px,calc(100% - 24px));max-height:90dvh;padding:18px}.wc-folder-dialog::backdrop{background:#0005}
.wc-folder-dialog form,.wc-folder-dialog label{display:grid;gap:7px}.wc-folder-dialog form{gap:12px}.wc-dialog-actions{justify-content:flex-end}
/* The host Modal portals this panel outside the settings page. */
.wc-preferences-dialog[role="dialog"]{width:680px;max-width:100%;height:620px;max-height:100%;min-height:0;overflow:hidden}
.wc-preferences-content{display:flex;flex-direction:column;flex:1;gap:14px;min-width:0;min-height:0;overflow:hidden}
.wc-preferences-content>:has(>.wc-preferences){flex:1;min-height:0;gap:12px;overflow:hidden}
.wc-preferences{display:flex;flex-direction:column;gap:16px;min-height:0;overflow:auto;font-size:13px;line-height:1.6}
.wc-preferences :is(h3,p){margin:0}.wc-preferences section{flex:none}.wc-preferences summary{cursor:pointer}
.wc-preferences-footer{display:flex;justify-content:flex-end}
.wc-start-setting{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-top:1px solid var(--dsw-alias-border-l2);padding-top:9px}
.wc-start-setting small{display:block}
.wc-preferences select,.wc-folder-dialog :is(textarea,select){width:100%;min-width:0;padding:7px 9px;color:inherit;font:inherit;background:var(--dsw-alias-bg-layer-2,Canvas);border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md)}.wc-folder-dialog textarea{resize:vertical}

`
