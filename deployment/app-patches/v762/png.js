// Local fallback for embedded views where canvas.toBlob returns null.
function igBackupPng762(canvas){
    const {width:w,height:h}=canvas,stride=w*4;
    const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
    const scan=new Uint8Array((stride+1)*h);
    for(let y=0;y<h;y++)scan.set(pixels.subarray(y*stride,(y+1)*stride),y*(stride+1)+1);
    const u32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
    // Zlib with stored blocks for views that lack CompressionStream.
    const bytes=new Uint8Array(6+scan.length+5*Math.ceil(scan.length/65535));
    bytes.set([120,1]);
    let offset=2,a=1,b=0;
    for(let start=0;start<scan.length;start+=65535){
     const block=scan.subarray(start,start+65535),n=block.length;
     bytes.set([Number(start+n===scan.length),n&255,n>>>8,~n&255,(~n>>>8)&255],offset);
     bytes.set(block,offset+5);offset+=5+n;
     for(const value of block){a=(a+value)%65521;b=(b+a)%65521}
    }
    bytes.set(u32((b<<16)|a),offset);
    function chunk(tag,data){
     const buf=new Uint8Array(data.length+12);
     buf.set(u32(data.length));buf.set(new TextEncoder().encode(tag),4);buf.set(data,8);
     let crc=-1;
     for(const value of buf.subarray(4,-4)){
      crc^=value;
      for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
     }
     buf.set(u32(~crc),buf.length-4);return buf;
    }
    return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),
     chunk('IHDR',[...u32(w),...u32(h),8,6,0,0,0]),chunk('IDAT',bytes),chunk('IEND',[])],{type:'image/png'});
}
