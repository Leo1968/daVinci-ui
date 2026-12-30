"""Submit only a measured failure or a specified change, in the original conversation."""
from run import *
from accept import trial
def update(kind):
    rec=json.loads((base/'work'/(kind+'-1.json')).read_text())
    old=v/'evidence'/(kind+'-1')/rec['runId']/'review'
    if kind=='orders':
        msg=edits[2]+' 保持 tr 布局。解决 space-scale 提醒，main 的 padding-block 用 var(--ds-space-32)，@container 的 48rem 换用规范断点 671px，并保证 834px 不拥挤。'
        rev=2
    else:
        codes=json.loads((old/'codes.json').read_text())
        if not any(codes.values()):raise ValueError('refuse unnecessary repair')
        rev=1
        msg='保持原设计、数据、选择器和所有交互功能，仅修复检查失败项目。禁止任何跳过规则。\n'+(old/'lint.log').read_text()+'\n'+(old/'report.md').read_text()
        if kind=='landing':msg+=' 把插画的两项测量数据移到插画下方独立的 HTML flex 读数栏，清楚标明示例，图中的设备依然保留。将 wrap 的左右边距设置为 var(--ds-margin)。'
        if kind=='dashboard':msg+=' 使用规范中的视口断点替换所有非规范容器查询和媒体查询，保留三渠道 .channel .count 和 .share，所有尺寸防止重叠。'
    execute(kind,rev,msg)
    trial(kind+'-'+str(rev))
    if kind=='orders':
        execute(kind,3)
        trial('orders-3')
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        jobs={k:pool.submit(update,k) for k in sys.argv[1:]}
        failures=[]
        for k,x in jobs.items():
            try:x.result()
            except Exception as e:
                import traceback
                traceback.print_exc()
                failures.append(k)
        if failures:sys.exit('failed: '+str(failures))
